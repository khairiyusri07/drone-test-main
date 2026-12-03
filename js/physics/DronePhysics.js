import * as THREE from 'three';
import { PIDController } from './PIDController.js';

export class DronePhysics {
    constructor(droneModel) {
        this.droneModel = droneModel;
        this.mesh = droneModel.mesh;

        // Drone Physical Properties (Ryze Tech Tello: 98 x 92.5 x 41 mm, 80g)
        this.mass = 0.080; // 80 grams
        this.gravity = 9.81;
        this.armLength = 0.065; // meters

        // State Vectors
        this.position = new THREE.Vector3(0, 1.5, 0);
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.quaternion = new THREE.Quaternion();
        this.angularVelocity = new THREE.Vector3(0, 0, 0);

        // Flight Controller State & Modes
        this.isArmed = true; // Drone motor power state (Armed = ON, Disarmed = OFF)
        this.isCrashed = false;
        this.flightMode = 'STABILIZED'; // 'STABILIZED', 'ACRO', 'HOVER'
        this.motorPowers = [0.25, 0.25, 0.25, 0.25]; // 0.0 to 1.0

        // Wind Vector
        this.windVector = new THREE.Vector3(0, 0, 0);

        // PID Controllers
        this.pidRoll = new PIDController(4.5, 0.05, 1.2);
        this.pidPitch = new PIDController(4.5, 0.05, 1.2);
        this.pidYaw = new PIDController(3.0, 0.02, 0.8);
        this.pidAltitude = new PIDController(3.5, 0.1, 1.5);

        // Hover height lock state & Self-Level Sensitivity
        this.levelSensitivity = 8.0;
        this.speedMultiplier = 1.0; // Adjustable flight speed scale (0.2x to 3.0x)
        this.targetAltitude = 1.5;
        this.yawTargetAltitude = null;
        this.isYawingActive = false;

        // Crash Callback & Cooldown
        this.onCrash = null;
        this.lastCrashTime = 0;

        // Reset mesh position
        this.mesh.position.copy(this.position);
    }

    toggleArm() {
        this.isArmed = !this.isArmed;
        if (!this.isArmed) {
            this.motorPowers = [0, 0, 0, 0];
        }
        return this.isArmed;
    }

    setArmed(state) {
        this.isArmed = !!state;
        if (!this.isArmed) {
            this.motorPowers = [0, 0, 0, 0];
        }
    }

    setSpeedMultiplier(scale) {
        this.speedMultiplier = Math.max(0.2, Math.min(3.0, parseFloat(scale) || 1.0));
    }

    resetPosition(x = 0, y = 1.5, z = 0) {
        this.isCrashed = false;
        this.isArmed = true;
        this.position.set(x, y, z);
        this.velocity.set(0, 0, 0);
        this.quaternion.identity();
        this.angularVelocity.set(0, 0, 0);
        this.motorPowers = [0.25, 0.25, 0.25, 0.25];
        this.targetAltitude = y;
        this.yawTargetAltitude = null;
        this.isYawingActive = false;
        this.mesh.position.copy(this.position);
        this.mesh.quaternion.copy(this.quaternion);
        this.pidRoll.reset();
        this.pidPitch.reset();
        this.pidYaw.reset();
        this.pidAltitude.reset();
    }

    setWind(speedKmH) {
        // Convert km/h to m/s
        const speedMs = speedKmH / 3.6;
        this.windVector.set(speedMs * 0.7, 0, speedMs * 0.7);
    }

    startCrashFall() {
        if (this.isCrashed) return;
        this.isCrashed = true;
        this.isArmed = false;
        this.motorPowers = [0, 0, 0, 0];

        this.velocity.x *= -0.35;
        this.velocity.z *= -0.35;
        this.velocity.y = Math.min(this.velocity.y * 0.2, 0.5);

        this.angularVelocity.set(
            (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 5),
            (Math.random() - 0.5) * 8,
            (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 5)
        );
    }

    update(inputs, delta, trackObjects = [], envType = 'school_hall', envColliders = []) {
        if (delta <= 0) return;
        delta = Math.min(delta, 0.05); // Cap max delta time for numerical stability

        if (this.isCrashed) {
            this.motorPowers = [0, 0, 0, 0];

            this.velocity.y -= this.gravity * delta;
            this.velocity.x *= 0.99;
            this.velocity.z *= 0.99;
            this.position.addScaledVector(this.velocity, delta);

            const angSpeed = this.angularVelocity.length();
            if (angSpeed > 0.001) {
                const deltaRotation = new THREE.Quaternion().setFromAxisAngle(
                    this.angularVelocity.clone().normalize(),
                    angSpeed * delta
                );
                this.quaternion.multiply(deltaRotation).normalize();
            }

            this.checkEnvironmentCollisions(envType, false, envColliders);

            const groundHeight = 0.15;
            if (this.position.y <= groundHeight) {
                this.position.y = groundHeight;
                if (this.velocity.y < -0.3) {
                    this.velocity.y = -this.velocity.y * 0.25;
                } else {
                    this.velocity.y = 0;
                }
                this.velocity.x *= 0.7;
                this.velocity.z *= 0.7;
                this.angularVelocity.multiplyScalar(0.6);
            }

            this.mesh.position.copy(this.position);
            this.mesh.quaternion.copy(this.quaternion);
            this.droneModel.updateRotors(this.motorPowers, delta);
            return;
        }

        // 1. Process Control Inputs (Throttle, Roll, Pitch, Yaw)
        const throttleInput = inputs.throttle; // 0.0 to 1.0 (0.5 = Neutral / Center)
        const rollInput = inputs.roll;         // -1.0 to +1.0
        const pitchInput = inputs.pitch;       // -1.0 to +1.0
        const yawInput = inputs.yaw;           // -1.0 to +1.0

        // Yaw Altitude Static Hold logic
        const isYawing = Math.abs(yawInput) > 0.01;
        if (isYawing) {
            if (!this.isYawingActive || this.yawTargetAltitude === null) {
                this.isYawingActive = true;
                this.yawTargetAltitude = this.position.y;
            }
            if (Math.abs(throttleInput - 0.5) <= 0.08) {
                this.targetAltitude = this.yawTargetAltitude;
                this.velocity.y *= 0.8;
                this.position.y = THREE.MathUtils.lerp(this.position.y, this.yawTargetAltitude, 0.25);
            } else {
                this.yawTargetAltitude = this.position.y;
            }
        } else {
            this.isYawingActive = false;
            this.yawTargetAltitude = null;
        }

        // Calculate Target Angles/Rates based on Flight Mode
        const speedScale = this.speedMultiplier || 1.0;
        let targetRollRate = 0;
        let targetPitchRate = 0;
        let targetYawRate = yawInput * 1.8 * speedScale; // Smooth realistic yaw rate (rad/s)

        // Extract Current Euler Angles (Roll, Pitch, Yaw) from Quaternion
        const euler = new THREE.Euler().setFromQuaternion(this.quaternion, 'YXZ');
        const currentRoll = euler.z;
        const currentPitch = euler.x;

        if (this.flightMode === 'STABILIZED') {
            // Realistic indoor micro-drone tilt (~18 deg at default sensitivity 8.0)
            const baseTiltDeg = this.levelSensitivity ? (this.levelSensitivity * 2.2) : 17.6;
            const maxTilt = THREE.MathUtils.degToRad(baseTiltDeg * Math.min(1.6, Math.sqrt(speedScale)));
            const targetRollAngle = -rollInput * maxTilt;
            const targetPitchAngle = pitchInput * maxTilt;

            targetRollRate = this.pidRoll.update(targetRollAngle, currentRoll, delta);
            targetPitchRate = this.pidPitch.update(targetPitchAngle, currentPitch, delta);
        } else if (this.flightMode === 'HOVER') {
            if (Math.abs(throttleInput - 0.5) > 0.05) {
                this.targetAltitude += (throttleInput - 0.5) * 3.0 * speedScale * delta;
                this.targetAltitude = Math.max(0.5, Math.min(100, this.targetAltitude));
            }
            targetRollRate = this.pidRoll.update(-rollInput * 0.25 * speedScale, currentRoll, delta);
            targetPitchRate = this.pidPitch.update(pitchInput * 0.25 * speedScale, currentPitch, delta);
        } else {
            targetRollRate = -rollInput * Math.PI * 1.5 * speedScale;
            targetPitchRate = pitchInput * Math.PI * 1.5 * speedScale;
        }

        // Calculate Motor Thrust Mixing
        const hoverThrustPerMotor = (this.mass * this.gravity) / 4.0;
        const maxClimbThrustPerMotor = (this.mass * this.gravity * 1.45 * Math.sqrt(speedScale)) / 4.0;
        const isNeutralThrottle = Math.abs(throttleInput - 0.5) <= 0.02;
        const isMovingHorizontally = Math.abs(pitchInput) > 0.01 || Math.abs(rollInput) > 0.01;

        let baseThrust = hoverThrustPerMotor;

        if (!this.isArmed) {
            this.targetAltitude = this.position.y;
            this.pidAltitude.reset();
        } else if (this.flightMode === 'HOVER' || (isYawing && Math.abs(throttleInput - 0.5) <= 0.08)) {
            const altLockTarget = (isYawing && this.yawTargetAltitude !== null) ? this.yawTargetAltitude : this.targetAltitude;
            const altCorrection = this.pidAltitude.update(altLockTarget, this.position.y, delta);
            baseThrust = hoverThrustPerMotor + altCorrection * 0.25 + (altLockTarget - this.position.y) * 2.5;
        } else if (this.flightMode === 'STABILIZED' && isNeutralThrottle) {
            // Keep targetAltitude synced while coasting vertically after throttle release, unless moving horizontally
            if (!isMovingHorizontally && Math.abs(this.velocity.y) > 0.15) {
                this.targetAltitude = this.position.y;
                this.pidAltitude.reset();
                this.velocity.y *= 0.92;
                baseThrust = hoverThrustPerMotor;
            } else {
                const altCorrection = this.pidAltitude.update(this.targetAltitude, this.position.y, delta);
                baseThrust = hoverThrustPerMotor + altCorrection * 0.25 + (this.targetAltitude - this.position.y) * 2.5;
                this.velocity.y *= 0.95;
            }
        } else {
            this.targetAltitude = this.position.y;
            this.pidAltitude.reset();
            if (throttleInput > 0.52) {
                const climbRatio = (throttleInput - 0.5) / 0.5;
                baseThrust = hoverThrustPerMotor + climbRatio * (maxClimbThrustPerMotor - hoverThrustPerMotor);
            } else if (throttleInput < 0.48) {
                const descentRatio = throttleInput / 0.5;
                baseThrust = descentRatio * hoverThrustPerMotor;
            } else {
                baseThrust = hoverThrustPerMotor;
                this.velocity.y *= 0.92;
            }
        }

        baseThrust = Math.max(0.05 * hoverThrustPerMotor, baseThrust);

        // Tilt compensation: compensate vertical thrust component when drone is tilted or rotating in yaw
        const droneUpY = new THREE.Vector3(0, 1, 0).applyQuaternion(this.quaternion).y;
        if (droneUpY > 0.25) {
            baseThrust /= droneUpY;
        }

        const rollCorrection = targetRollRate * 0.25;
        const pitchCorrection = targetPitchRate * 0.25;
        const yawCorrection = targetYawRate * 0.15;

        let f1 = baseThrust - rollCorrection + pitchCorrection + yawCorrection;
        let f2 = baseThrust + rollCorrection + pitchCorrection - yawCorrection;
        let f3 = baseThrust - rollCorrection - pitchCorrection - yawCorrection;
        let f4 = baseThrust + rollCorrection - pitchCorrection + yawCorrection;

        const maxMotorForce = Math.max(hoverThrustPerMotor * 3.0, maxClimbThrustPerMotor * 1.2);
        f1 = Math.max(0, Math.min(maxMotorForce, f1));
        f2 = Math.max(0, Math.min(maxMotorForce, f2));
        f3 = Math.max(0, Math.min(maxMotorForce, f3));
        f4 = Math.max(0, Math.min(maxMotorForce, f4));

        if (!this.isArmed) {
            f1 = 0; f2 = 0; f3 = 0; f4 = 0;
            this.motorPowers = [0, 0, 0, 0];
        } else {
            this.motorPowers = [
                f1 / maxMotorForce,
                f2 / maxMotorForce,
                f3 / maxMotorForce,
                f4 / maxMotorForce
            ];
        }

        // 2. Sum Forces & Acceleration
        const totalThrust = f1 + f2 + f3 + f4;
        const thrustLocal = new THREE.Vector3(0, totalThrust, 0);
        const thrustWorld = thrustLocal.clone().applyQuaternion(this.quaternion);

        const gravityWorld = new THREE.Vector3(0, -this.mass * this.gravity, 0);
        const totalVel = this.velocity.clone().sub(this.windVector);
        // Combined linear damping (natural air/optical-flow resistance) + quadratic aerodynamic drag
        const linearDrag = totalVel.clone().multiplyScalar(-0.055);
        const quadDrag = totalVel.clone().multiplyScalar(-0.025 * totalVel.length());
        const dragForce = linearDrag.add(quadDrag);

        const netForce = new THREE.Vector3().add(thrustWorld).add(gravityWorld).add(dragForce);

        const acceleration = netForce.divideScalar(this.mass);

        this.velocity.addScaledVector(acceleration, delta);
        this.position.addScaledVector(this.velocity, delta);

        // 3. Integrate Rotations
        const angularAcceleration = new THREE.Vector3(
            (targetPitchRate - this.angularVelocity.x) * 10.0,
            (targetYawRate - this.angularVelocity.y) * 8.0,
            (targetRollRate - this.angularVelocity.z) * 10.0
        );

        this.angularVelocity.addScaledVector(angularAcceleration, delta);

        const deltaRotation = new THREE.Quaternion().setFromAxisAngle(
            this.angularVelocity.clone().normalize(),
            this.angularVelocity.length() * delta
        );
        if (this.angularVelocity.length() > 0.0001) {
            this.quaternion.multiply(deltaRotation).normalize();
        }

        if (inputs.brake) {
            this.velocity.multiplyScalar(0.92);
            this.angularVelocity.multiplyScalar(0.85);
        }

        // 4. Ground Collision Response
        const groundHeight = 0.15;
        if (this.position.y <= groundHeight) {
            this.position.y = groundHeight;
            if (this.velocity.y < 0) {
                this.velocity.y = -this.velocity.y * 0.25;
            }
            this.velocity.x *= 0.8;
            this.velocity.z *= 0.8;
            this.angularVelocity.multiplyScalar(0.5);

            if (this.flightMode === 'STABILIZED') {
                const targetQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), euler.y);
                this.quaternion.slerp(targetQuat, 0.1);
            }
        }

        // 5. 3D Track Objects & Environment Wall Collision Detection
        this.checkEnvironmentCollisions(envType, true, envColliders);
        this.checkPropCollisions(trackObjects);

        // Sync 3D Mesh
        this.mesh.position.copy(this.position);
        this.mesh.quaternion.copy(this.quaternion);

        // Animate Rotors
        this.droneModel.updateRotors(this.motorPowers, delta);
    }

    triggerCrash(propType) {
        const now = performance.now();
        if (now - this.lastCrashTime < 600) return; // 600ms cooldown to avoid multi-trigger
        this.lastCrashTime = now;

        if (this.onCrash) {
            this.onCrash(propType);
        }
    }

    checkEnvironmentCollisions(envType, shouldTriggerCrash = true, envColliders = []) {
        const droneRadius = 0.12;

        if (envType === 'school_hall') {
            const wallHalfThickness = 0.225;
            const margin = wallHalfThickness + droneRadius;
            const maxX = 15.0 - margin;
            const maxZ = 9.0 - margin;
            const wallHeight = 7.0;

            if (this.position.y <= wallHeight) {
                let hitWall = false;

                if (this.position.x < -maxX) {
                    this.position.x = -maxX;
                    if (this.velocity.x < 0) this.velocity.x = 0;
                    hitWall = true;
                } else if (this.position.x > maxX) {
                    this.position.x = maxX;
                    if (this.velocity.x > 0) this.velocity.x = 0;
                    hitWall = true;
                }

                if (this.position.z < -maxZ) {
                    this.position.z = -maxZ;
                    if (this.velocity.z < 0) this.velocity.z = 0;
                    hitWall = true;
                } else if (this.position.z > maxZ) {
                    this.position.z = maxZ;
                    if (this.velocity.z > 0) this.velocity.z = 0;
                    hitWall = true;
                }

                if (hitWall && shouldTriggerCrash) {
                    this.triggerCrash('wall');
                    return;
                }
            }
        }

        if (!envColliders || envColliders.length === 0) return;

        for (let i = 0; i < envColliders.length; i++) {
            const c = envColliders[i];

            if (c.type === 'box') {
                const y = this.position.y;
                if (y < c.minY - droneRadius || y > c.maxY + droneRadius) continue;

                const dx = this.position.x - c.x;
                const dz = this.position.z - c.z;
                const rot = c.rotY || 0;
                const cos = Math.cos(-rot);
                const sin = Math.sin(-rot);
                const lx = dx * cos - dz * sin;
                const lz = dx * sin + dz * cos;

                const limX = c.halfW + droneRadius;
                const limZ = c.halfD + droneRadius;

                if (Math.abs(lx) < limX && Math.abs(lz) < limZ) {
                    const penX = limX - Math.abs(lx);
                    const penZ = limZ - Math.abs(lz);
                    const penY = (c.maxY + droneRadius) - y;

                    if (penY > 0 && penY < penX && penY < penZ && y > c.maxY - 0.5) {
                        this.position.y = c.maxY + droneRadius;
                        if (this.velocity.y < 0) this.velocity.y = 0;
                    } else if (penX < penZ) {
                        const pushLocalX = (lx >= 0 ? 1 : -1) * penX;
                        const wCos = Math.cos(rot);
                        const wSin = Math.sin(rot);
                        this.position.x += pushLocalX * wCos;
                        this.position.z += pushLocalX * wSin;
                        this.velocity.x = 0;
                        this.velocity.z = 0;
                    } else {
                        const pushLocalZ = (lz >= 0 ? 1 : -1) * penZ;
                        const wCos = Math.cos(rot);
                        const wSin = Math.sin(rot);
                        this.position.x += -pushLocalZ * wSin;
                        this.position.z += pushLocalZ * wCos;
                        this.velocity.x = 0;
                        this.velocity.z = 0;
                    }

                    if (shouldTriggerCrash) {
                        this.triggerCrash(c.label || 'building');
                        return;
                    }
                }
            } else if (c.type === 'cylinder') {
                const y = this.position.y;
                if (y < c.minY - droneRadius || y > c.maxY + droneRadius) continue;

                const dx = this.position.x - c.x;
                const dz = this.position.z - c.z;
                const dist = Math.hypot(dx, dz);
                const minDist = c.radius + droneRadius;

                if (dist < minDist && dist > 0.0001) {
                    const nx = dx / dist;
                    const nz = dz / dist;
                    this.position.x = c.x + nx * minDist;
                    this.position.z = c.z + nz * minDist;

                    const radialVel = this.velocity.x * nx + this.velocity.z * nz;
                    if (radialVel < 0) {
                        this.velocity.x -= radialVel * nx;
                        this.velocity.z -= radialVel * nz;
                    }

                    if (shouldTriggerCrash) {
                        this.triggerCrash(c.label || 'tree');
                        return;
                    }
                }
            }
        }
    }

    checkPropCollisions(trackObjects) {
        if (!trackObjects || trackObjects.length === 0) return;

        const droneRadius = 0.12; // Physical collision radius for Tello
        const dronePos = this.position;

        for (let i = 0; i < trackObjects.length; i++) {
            const obj = trackObjects[i];
            const type = obj.userData.type;
            const objPos = obj.position;
            const rotY = obj.rotation.y || 0;

            if (type === 'tunnel') {
                // ── Rectangular Tunnel Collision (1m x 1m x 1m open front & back) ──
                const localDrone = dronePos.clone().sub(objPos).applyAxisAngle(new THREE.Vector3(0, 1, 0), -rotY);
                const W = 1.0;
                const H = 1.0;
                const D = 1.0;

                // Check if drone is inside tunnel depth envelope (Z zone)
                if (Math.abs(localDrone.z) <= (D / 2 + droneRadius) && localDrone.y >= 0 && localDrone.y <= (H + droneRadius + 0.1)) {
                    let collided = false;

                    // 1. Left/Right Side Wall Posts & Frame Collision
                    if (Math.abs(localDrone.x) >= (W / 2 - droneRadius) && Math.abs(localDrone.x) <= (W / 2 + droneRadius + 0.15)) {
                        collided = true;
                    }

                    // 2. Roof Ceiling Crossbars Collision
                    if (localDrone.y >= (H - droneRadius) && Math.abs(localDrone.x) <= (W / 2 + droneRadius)) {
                        collided = true;
                    }

                    // 3. Corner Posts (4 vertical cylinders at corners)
                    const postRadius = 0.05 + droneRadius;
                    const corners = [[-W / 2, D / 2], [W / 2, D / 2], [-W / 2, -D / 2], [W / 2, -D / 2]];
                    for (const [cx, cz] of corners) {
                        const dist = Math.sqrt(Math.pow(localDrone.x - cx, 2) + Math.pow(localDrone.z - cz, 2));
                        if (dist < postRadius) {
                            collided = true;
                            break;
                        }
                    }

                    if (collided) {
                        this.triggerCrash('tunnel');
                        return;
                    }
                }
            } else if (type === 'gate_1m') {
                // 1m x 1m Gate Frame (Posts and Top Bar)
                const localDrone = dronePos.clone().sub(objPos).applyAxisAngle(new THREE.Vector3(0, 1, 0), -rotY);
                const postRadius = 0.08 + droneRadius;
                const leftDist = Math.sqrt(Math.pow(localDrone.x - (-0.5), 2) + Math.pow(localDrone.z, 2));
                const rightDist = Math.sqrt(Math.pow(localDrone.x - 0.5, 2) + Math.pow(localDrone.z, 2));

                if (localDrone.y >= 0 && localDrone.y <= 1.1) {
                    if (leftDist < postRadius || rightDist < postRadius) {
                        this.triggerCrash('gate_1m');
                        return;
                    }
                }
                if (Math.abs(localDrone.x) <= 0.55 && Math.abs(localDrone.z) <= 0.15 && Math.abs(localDrone.y - 1.0) < 0.15) {
                    this.triggerCrash('gate_1m');
                    return;
                }
            } else if (type === 'ring') {
                // Ring Checkpoint (Outer Ring Frame Collision)
                const localDrone = dronePos.clone().sub(objPos).applyAxisAngle(new THREE.Vector3(0, 1, 0), -rotY);
                if (Math.abs(localDrone.z) <= 0.15) {
                    const distFromCenter = Math.sqrt(Math.pow(localDrone.x, 2) + Math.pow(localDrone.y - 1.0, 2));
                    const ringRadius = 0.6;
                    const ringThickness = 0.06 + droneRadius;
                    if (distFromCenter >= (ringRadius - ringThickness) && distFromCenter <= (ringRadius + ringThickness)) {
                        this.triggerCrash('ring');
                        return;
                    }
                }
            } else if (type === 'pole_1m' || type === 'slalom') {
                const height = (type === 'pole_1m') ? 1.0 : 1.5;
                const poleRadius = 0.12 + droneRadius;

                if (dronePos.y >= 0 && dronePos.y <= height + 0.1) {
                    const dx = dronePos.x - objPos.x;
                    const dz = dronePos.z - objPos.z;
                    const distHoriz = Math.sqrt(dx * dx + dz * dz);
                    if (distHoriz < poleRadius && distHoriz > 0.0001) {
                        this.triggerCrash(type);
                        return;
                    }
                }
            } else if (type === 'barrier') {
                const localDrone = dronePos.clone().sub(objPos).applyAxisAngle(new THREE.Vector3(0, 1, 0), -rotY);
                if (Math.abs(localDrone.x) <= 1.2 && Math.abs(localDrone.z) <= 0.4 && localDrone.y >= 0 && localDrone.y <= 1.5) {
                    this.triggerCrash('barrier');
                    return;
                }
            }
        }
    }
}
