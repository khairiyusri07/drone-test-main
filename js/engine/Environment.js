import * as THREE from 'three';

export class EnvironmentManager {
    constructor(sceneManager) {
        this.sceneManager = sceneManager;
        this.scene = sceneManager.scene;
        this.currentEnv = 'school_hall';
        this.envObjects = [];
        this.colliders = [];
        this.pedestrians = [];
        this.birds = [];

        // Base Ground Plane Mesh
        this.groundMesh = null;
    }

    loadEnvironment(envType) {
        this.clearCurrentEnvironment();
        this.currentEnv = envType;

        switch (envType) {
            case 'outdoor':
                this.buildOutdoorPark();
                break;
            case 'cyber':
                this.buildCyberCity();
                break;
            case 'canyon':
                this.buildCanyonIsland();
                break;
            case 'hangar':
                this.buildTrainingHangar();
                break;
            case 'sandbox':
                this.buildSandboxField();
                break;
            case 'school_hall':
            default:
                this.buildSchoolHall();
                break;
        }
    }

    clearCurrentEnvironment() {
        this.envObjects.forEach(obj => {
            this.scene.remove(obj);
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
                else obj.material.dispose();
            }
        });
        this.envObjects = [];
        this.colliders = [];
        this.pedestrians = [];
        this.birds = [];
    }

    // 1. REALISTIC SCHOOL ASSEMBLY & SPORTS HALL (30.0m x 18.0m x 7.0m Real World Dimensions)
    buildSchoolHall() {
        this.scene.background = new THREE.Color(0x2b3548);
        this.scene.fog = null;

        if (this.sceneManager.ambientLight) {
            this.sceneManager.ambientLight.color.setHex(0xffffff);
            this.sceneManager.ambientLight.intensity = 1.2;
        }
        if (this.sceneManager.dirLight) {
            this.sceneManager.dirLight.color.setHex(0xfff8ee);
            this.sceneManager.dirLight.intensity = 1.8;
            this.sceneManager.dirLight.position.set(10, 20, 10);
        }
        if (this.sceneManager.hemiLight) {
            this.sceneManager.hemiLight.color.setHex(0xffffff);
            this.sceneManager.hemiLight.groundColor.setHex(0x334455);
            this.sceneManager.hemiLight.intensity = 0.6;
        }

        // Realistic Polished Wooden Basketball & Sports Parquet Floor (30m x 18m)
        const floorGeo = new THREE.PlaneGeometry(30, 18, 30, 18);
        const floorMat = new THREE.MeshStandardMaterial({
            color: 0xc8965d,
            roughness: 0.3,
            metalness: 0.1
        });
        this.groundMesh = new THREE.Mesh(floorGeo, floorMat);
        this.groundMesh.rotation.x = -Math.PI / 2;
        this.groundMesh.receiveShadow = true;
        this.scene.add(this.groundMesh);
        this.envObjects.push(this.groundMesh);

        // Painted Basketball Court Boundary Lines (26m x 14m inside 30m x 18m hall)
        const lineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
        const blueLineMat = new THREE.MeshStandardMaterial({ color: 0x2b5c8f, roughness: 0.5 });

        // Center Court Circle (1.8m radius)
        const centerCircleGeo = new THREE.RingGeometry(1.75, 1.85, 36);
        const centerCircle = new THREE.Mesh(centerCircleGeo, blueLineMat);
        centerCircle.rotation.x = Math.PI / 2;
        centerCircle.position.y = 0.005;
        this.scene.add(centerCircle);
        this.envObjects.push(centerCircle);

        // Court Boundary Rectangle Mesh (26m x 14m)
        const boundBox = new THREE.BoxGeometry(26, 0.005, 14);
        const boundMesh = new THREE.Mesh(boundBox, lineMat);
        boundMesh.position.y = 0.004;
        this.scene.add(boundMesh);
        this.envObjects.push(boundMesh);

        // School Hall Walls (30m Length x 18m Width x 7m Height)
        const upperWallMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd1, roughness: 0.8 });
        const lowerWoodMat = new THREE.MeshStandardMaterial({ color: 0x6e431f, roughness: 0.4 });

        const walls = [
            { pos: [0, 3.5, -9], rot: [0, 0, 0], size: [30, 7, 0.4] },
            { pos: [0, 3.5, 9], rot: [0, 0, 0], size: [30, 7, 0.4] },
            { pos: [-15, 3.5, 0], rot: [0, Math.PI / 2, 0], size: [18, 7, 0.4] },
            { pos: [15, 3.5, 0], rot: [0, Math.PI / 2, 0], size: [18, 7, 0.4] }
        ];

        walls.forEach(w => {
            // Upper Wall Mesh
            const wallGeo = new THREE.BoxGeometry(...w.size);
            const wall = new THREE.Mesh(wallGeo, upperWallMat);
            wall.position.set(...w.pos);
            wall.rotation.set(...w.rot);
            wall.receiveShadow = true;
            this.scene.add(wall);
            this.envObjects.push(wall);

            // Lower Wood Paneling Wainscoting (Height = 2.0m)
            const woodSize = [w.size[0], 2.0, w.size[2] + 0.05];
            const woodGeo = new THREE.BoxGeometry(...woodSize);
            const woodPanel = new THREE.Mesh(woodGeo, lowerWoodMat);
            woodPanel.position.set(w.pos[0], 1.0, w.pos[2]);
            woodPanel.rotation.set(...w.rot);
            woodPanel.receiveShadow = true;
            this.scene.add(woodPanel);
            this.envObjects.push(woodPanel);
        });

        // School Assembly Stage Platform (Far Wall: x = -13.5m, Height = 0.8m)
        const stageGeo = new THREE.BoxGeometry(3.0, 0.8, 10.0);
        const stageMat = new THREE.MeshStandardMaterial({ color: 0x5a3617, roughness: 0.3 });
        const stage = new THREE.Mesh(stageGeo, stageMat);
        stage.position.set(-13.5, 0.4, 0);
        stage.receiveShadow = true;
        this.scene.add(stage);
        this.envObjects.push(stage);

        // Stage Red Velvet Curtains
        const curtainMat = new THREE.MeshStandardMaterial({ color: 0x8b0000, roughness: 0.9 });
        const curtainLeftGeo = new THREE.BoxGeometry(0.3, 5.0, 3.0);
        const curtainLeft = new THREE.Mesh(curtainLeftGeo, curtainMat);
        curtainLeft.position.set(-14.7, 3.3, -3.5);
        this.scene.add(curtainLeft);
        this.envObjects.push(curtainLeft);

        const curtainRight = new THREE.Mesh(curtainLeftGeo, curtainMat);
        curtainRight.position.set(-14.7, 3.3, 3.5);
        this.scene.add(curtainRight);
        this.envObjects.push(curtainRight);

        // Official FIBA Basketball Hoops & Backboards (3.05m Rim Height)
        const backboardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
        const rimMat = new THREE.MeshStandardMaterial({ color: 0xff4500 });

        // Left Hoop (x = -13m)
        const bbLeftGeo = new THREE.BoxGeometry(0.08, 1.05, 1.8);
        const bbLeft = new THREE.Mesh(bbLeftGeo, backboardMat);
        bbLeft.position.set(-13.0, 3.4, 0);
        this.scene.add(bbLeft);
        this.envObjects.push(bbLeft);

        const rimLeftGeo = new THREE.TorusGeometry(0.225, 0.02, 12, 24);
        const rimLeft = new THREE.Mesh(rimLeftGeo, rimMat);
        rimLeft.rotation.x = Math.PI / 2;
        rimLeft.position.set(-12.6, 3.05, 0);
        this.scene.add(rimLeft);
        this.envObjects.push(rimLeft);

        // Right Hoop (x = +13m)
        const bbRight = new THREE.Mesh(bbLeftGeo, backboardMat);
        bbRight.position.set(13.0, 3.4, 0);
        this.scene.add(bbRight);
        this.envObjects.push(bbRight);

        const rimRight = new THREE.Mesh(rimLeftGeo, rimMat);
        rimRight.rotation.x = Math.PI / 2;
        rimRight.position.set(12.6, 3.05, 0);
        this.scene.add(rimRight);
        this.envObjects.push(rimRight);

        // Overhead Roof Trusses & Hanging Gymnasium Lights (Ceiling Height = 7.0m)
        const trussMat = new THREE.MeshStandardMaterial({ color: 0x4a5568, metalness: 0.8 });
        const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff5e6, emissive: 0xfff5e6, emissiveIntensity: 1.0 });

        for (let x = -10; x <= 10; x += 5) {
            const trussGeo = new THREE.BoxGeometry(0.4, 0.4, 17.6);
            const truss = new THREE.Mesh(trussGeo, trussMat);
            truss.position.set(x, 6.7, 0);
            this.scene.add(truss);
            this.envObjects.push(truss);

            for (let z = -6; z <= 6; z += 6) {
                const lampGeo = new THREE.CylinderGeometry(0.25, 0.35, 0.2, 16);
                const lamp = new THREE.Mesh(lampGeo, lampMat);
                lamp.position.set(x, 6.4, z);
                this.scene.add(lamp);
                this.envObjects.push(lamp);
            }
        }
    }

    // 2. SANDBOX FIELD
    buildSandboxField() {
        this.scene.background = new THREE.Color(0x0a0f1d);
        this.scene.fog.color.setHex(0x0a0f1d);
        this.scene.fog.density = 0.002;

        const groundGeo = new THREE.PlaneGeometry(100, 100, 40, 40);
        const groundMat = new THREE.MeshStandardMaterial({
            color: 0x0c1222,
            roughness: 0.8,
            metalness: 0.2
        });

        this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
        this.groundMesh.rotation.x = -Math.PI / 2;
        this.groundMesh.receiveShadow = true;
        this.scene.add(this.groundMesh);
        this.envObjects.push(this.groundMesh);

        const gridHelper = new THREE.GridHelper(100, 100, 0x00f0ff, 0x162238);
        gridHelper.position.y = 0.01;
        this.scene.add(gridHelper);
        this.envObjects.push(gridHelper);
    }

    // 3. CYBERPUNK NEON CITY
    buildCyberCity() {
        this.scene.background = new THREE.Color(0x03050c);
        this.scene.fog.color.setHex(0x03050c);
        this.scene.fog.density = 0.003;

        const groundGeo = new THREE.PlaneGeometry(200, 200);
        const groundMat = new THREE.MeshStandardMaterial({ color: 0x05070e, roughness: 0.3, metalness: 0.9 });
        const ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);
        this.envObjects.push(ground);

        const gridHelper = new THREE.GridHelper(200, 100, 0x9d4edd, 0x160c28);
        gridHelper.position.y = 0.02;
        this.scene.add(gridHelper);
        this.envObjects.push(gridHelper);
    }

    // 4. CANYON ISLAND
    buildCanyonIsland() {
        this.scene.background = new THREE.Color(0x0e1b2e);
        this.scene.fog.color.setHex(0x0e1b2e);
        this.scene.fog.density = 0.0025;

        const waterGeo = new THREE.PlaneGeometry(200, 200);
        const waterMat = new THREE.MeshStandardMaterial({ color: 0x004466, roughness: 0.1, metalness: 0.8, opacity: 0.85, transparent: true });
        const water = new THREE.Mesh(waterGeo, waterMat);
        water.rotation.x = -Math.PI / 2;
        water.position.y = -0.5;
        this.scene.add(water);
        this.envObjects.push(water);
    }

    // 5. INDOOR TRAINING HANGAR
    buildTrainingHangar() {
        this.scene.background = new THREE.Color(0x0b0d12);
        this.scene.fog.color.setHex(0x0b0d12);
        this.scene.fog.density = 0.005;

        const floorGeo = new THREE.PlaneGeometry(80, 80);
        const floorMat = new THREE.MeshStandardMaterial({ color: 0x1a1e29, roughness: 0.6, metalness: 0.3 });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.scene.add(floor);
        this.envObjects.push(floor);
    }

    // 6. REALISTIC OUTDOOR PARK & FLIGHT FIELD (Expanded World)
    buildOutdoorPark() {
        this.scene.background = new THREE.Color(0x9bd0f5);
        this.scene.fog = new THREE.FogExp2(0xc4dff2, 0.0028);

        // Warm Natural Sunlight & Sky/Grass Hemisphere Lighting
        if (this.sceneManager.ambientLight) {
            this.sceneManager.ambientLight.color.setHex(0xfffaf0);
            this.sceneManager.ambientLight.intensity = 0.65;
        }
        if (this.sceneManager.dirLight) {
            this.sceneManager.dirLight.color.setHex(0xfff3d6);
            this.sceneManager.dirLight.intensity = 2.3;
            this.sceneManager.dirLight.position.set(35, 50, 28);
        }
        if (this.sceneManager.hemiLight) {
            this.sceneManager.hemiLight.color.setHex(0x8ecae6);
            this.sceneManager.hemiLight.groundColor.setHex(0x3b5c2a);
            this.sceneManager.hemiLight.intensity = 0.85;
        }

        // 1. Gradient Sky Dome (Expanded 360m radius)
        const skyGeo = new THREE.SphereGeometry(360, 32, 24);
        const skyMat = new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            uniforms: {
                topColor: { value: new THREE.Color(0x2a75c7) },
                midColor: { value: new THREE.Color(0x7ec0ee) },
                bottomColor: { value: new THREE.Color(0xdbeeff) }
            },
            vertexShader: `
                varying vec3 vWorldPosition;
                void main() {
                    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
                    vWorldPosition = worldPosition.xyz;
                    gl_Position = projectionMatrix * viewMatrix * worldPosition;
                }
            `,
            fragmentShader: `
                uniform vec3 topColor;
                uniform vec3 midColor;
                uniform vec3 bottomColor;
                varying vec3 vWorldPosition;
                void main() {
                    float h = normalize(vWorldPosition).y;
                    vec3 col = mix(bottomColor, midColor, smoothstep(0.0, 0.25, max(h, 0.0)));
                    col = mix(col, topColor, smoothstep(0.25, 0.85, max(h, 0.0)));
                    gl_FragColor = vec4(col, 1.0);
                }
            `
        });
        const skyDome = new THREE.Mesh(skyGeo, skyMat);
        this.scene.add(skyDome);
        this.envObjects.push(skyDome);

        // Sun Glow Disc
        const sunGeo = new THREE.SphereGeometry(8, 20, 20);
        const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff7d6, fog: false });
        const sun = new THREE.Mesh(sunGeo, sunMat);
        sun.position.set(140, 180, 110);
        this.scene.add(sun);
        this.envObjects.push(sun);

        // 2. Procedural Realistic Grass Texture (420m x 420m)
        const grassCanvas = document.createElement('canvas');
        grassCanvas.width = 256;
        grassCanvas.height = 256;
        const gCtx = grassCanvas.getContext('2d');
        gCtx.fillStyle = '#3f6d2c';
        gCtx.fillRect(0, 0, 256, 256);

        const grassPalette = ['#355e24', '#497d32', '#528739', '#2e541f', '#5c8f3e'];
        for (let i = 0; i < 6500; i++) {
            gCtx.fillStyle = grassPalette[i % grassPalette.length];
            const gx = Math.random() * 256;
            const gy = Math.random() * 256;
            const w = 1 + Math.random() * 2;
            const h = 2 + Math.random() * 4;
            gCtx.fillRect(gx, gy, w, h);
        }
        const grassTex = new THREE.CanvasTexture(grassCanvas);
        grassTex.wrapS = THREE.RepeatWrapping;
        grassTex.wrapT = THREE.RepeatWrapping;
        grassTex.repeat.set(80, 80);
        grassTex.colorSpace = THREE.SRGBColorSpace;

        const groundGeo = new THREE.PlaneGeometry(420, 420);
        const groundMat = new THREE.MeshStandardMaterial({
            map: grassTex,
            roughness: 0.92,
            metalness: 0.02
        });
        this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
        this.groundMesh.rotation.x = -Math.PI / 2;
        this.groundMesh.receiveShadow = true;
        this.scene.add(this.groundMesh);
        this.envObjects.push(this.groundMesh);

        // 3. Central Asphalt / Concrete Flight Pad & Runway Strip
        const padMat = new THREE.MeshStandardMaterial({ color: 0x4b5159, roughness: 0.85, metalness: 0.05 });
        const padGeo = new THREE.CylinderGeometry(3.2, 3.3, 0.03, 36);
        const pad = new THREE.Mesh(padGeo, padMat);
        pad.position.set(0, 0.015, 0);
        pad.receiveShadow = true;
        this.scene.add(pad);
        this.envObjects.push(pad);

        const ringGeo = new THREE.RingGeometry(2.5, 2.7, 36);
        const ringMat = new THREE.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.6 });
        const padRing = new THREE.Mesh(ringGeo, ringMat);
        padRing.rotation.x = -Math.PI / 2;
        padRing.position.y = 0.032;
        this.scene.add(padRing);
        this.envObjects.push(padRing);

        // 3b. Pedestrian Walkways (Jalan Pejalan Kaki) & Neighborhood Road
        const paverMat = new THREE.MeshStandardMaterial({ color: 0xc5bfb2, roughness: 0.88 });
        const curbMat = new THREE.MeshStandardMaterial({ color: 0x8c877d, roughness: 0.9 });
        const roadMat = new THREE.MeshStandardMaterial({ color: 0x383c42, roughness: 0.85 });

        const addWalkwaySegment = (x, z, w, l, rotY = 0) => {
            const grp = new THREE.Group();
            const curb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.02, l + 0.24), curbMat);
            curb.position.y = 0.01;
            curb.receiveShadow = true;
            grp.add(curb);

            const path = new THREE.Mesh(new THREE.BoxGeometry(w, 0.032, l), paverMat);
            path.position.y = 0.016;
            path.receiveShadow = true;
            grp.add(path);

            grp.position.set(x, 0, z);
            grp.rotation.y = rotY;
            this.scene.add(grp);
            this.envObjects.push(grp);
        };

        // Park Loop Walkway (±23m perimeter)
        addWalkwaySegment(0, -23, 48.2, 2.2);
        addWalkwaySegment(0, 23, 48.2, 2.2);
        addWalkwaySegment(-23, 0, 2.2, 43.8);
        addWalkwaySegment(23, 0, 2.2, 43.8);

        // Cross Walkways connecting Takeoff Pad to Gazebo, Playground, and Entrances
        addWalkwaySegment(0, -11.5, 2.0, 20.0);
        addWalkwaySegment(0, 11.5, 2.0, 20.0);
        addWalkwaySegment(-16.5, 0, 29.0, 2.0);
        addWalkwaySegment(11.5, 0, 20.0, 2.0);
        addWalkwaySegment(9.5, -9.5, 1.8, 17.0, -Math.PI / 4);
        addWalkwaySegment(-9.5, 9.5, 1.8, 18.0, -Math.PI / 4);

        // Outer Neighborhood Asphalt Road & Sidewalk Loop (±33m)
        const addRoad = (x, z, w, l) => {
            const road = new THREE.Mesh(new THREE.BoxGeometry(w, 0.025, l), roadMat);
            road.position.set(x, 0.012, z);
            road.receiveShadow = true;
            this.scene.add(road);
            this.envObjects.push(road);
        };
        addRoad(0, -33, 72, 4.6);
        addRoad(0, 33, 72, 4.6);
        addRoad(-33, 0, 4.6, 61.4);
        addRoad(33, 0, 4.6, 61.4);

        // Sidewalks flanking the outer road
        addWalkwaySegment(0, -29.8, 61.5, 1.5);
        addWalkwaySegment(0, 29.8, 61.5, 1.5);
        addWalkwaySegment(-29.8, 0, 1.5, 58.0);
        addWalkwaySegment(29.8, 0, 1.5, 58.0);

        // Park Lamp Posts along the Walkways (with colliders)
        const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x2c333a, roughness: 0.5, metalness: 0.6 });
        const lampBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff3cc, emissive: 0xffe49e, emissiveIntensity: 0.8 });
        const lampSpots = [
            [-12, -21.6], [12, -21.6], [-12, 21.6], [12, 21.6],
            [-21.6, -12], [-21.6, 12], [21.6, -12], [21.6, 12]
        ];
        lampSpots.forEach(([lx, lz]) => {
            const lamp = new THREE.Group();
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 8), lampPoleMat);
            pole.position.y = 1.8;
            pole.castShadow = true;
            lamp.add(pole);
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), lampBulbMat);
            head.position.y = 3.65;
            lamp.add(head);
            lamp.position.set(lx, 0, lz);
            this.scene.add(lamp);
            this.envObjects.push(lamp);

            this.colliders.push({ type: 'cylinder', x: lx, z: lz, radius: 0.14, minY: 0, maxY: 3.85, label: 'lamp' });
        });

        // 4. Rolling Distant Hills Around the Expanded Perimeter
        const hillMat = new THREE.MeshStandardMaterial({ color: 0x3b662d, roughness: 0.95 });
        const farHillMat = new THREE.MeshStandardMaterial({ color: 0x4c7858, roughness: 0.95 });
        for (let i = 0; i < 22; i++) {
            const angle = (i / 22) * Math.PI * 2;
            const dist = 135 + (i % 3) * 24;
            const radius = 26 + (i % 4) * 9;
            const heightScale = 0.45 + (i % 3) * 0.22;
            const hillGeo = new THREE.SphereGeometry(radius, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2);
            const hill = new THREE.Mesh(hillGeo, i % 2 === 0 ? hillMat : farHillMat);
            hill.scale.set(1.5, heightScale, 1.15);
            hill.position.set(Math.cos(angle) * dist, -0.5, Math.sin(angle) * dist);
            hill.receiveShadow = true;
            this.scene.add(hill);
            this.envObjects.push(hill);
        }

        // 5. Realistic Houses, Park Pavilion, Shop & Townhouses
        const glassMat = new THREE.MeshStandardMaterial({ color: 0x3a6a8a, roughness: 0.15, metalness: 0.7 });
        const frameMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.6 });
        const doorMat = new THREE.MeshStandardMaterial({ color: 0x5b341c, roughness: 0.7 });
        const concreteMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.9 });

        const createHouse = (x, z, rotY, wallHex, roofHex, scale = 1.0, twoStory = false) => {
            const house = new THREE.Group();
            const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.8 });
            const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.75 });

            const w = 6.2 * scale;
            const d = 5.2 * scale;
            const h = (twoStory ? 5.2 : 3.1) * scale;

            // Foundation
            const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.25, d + 0.4), concreteMat);
            base.position.y = 0.125;
            base.receiveShadow = true;
            house.add(base);

            // Main Body
            const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
            body.position.y = 0.25 + h / 2;
            body.castShadow = true;
            body.receiveShadow = true;
            house.add(body);

            // Hip Roof
            const roofH = 2.0 * scale;
            const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, roofH, 4), roofMat);
            roof.position.y = 0.25 + h + roofH / 2 - 0.05;
            roof.rotation.y = Math.PI / 4;
            roof.scale.set(1.0, 1.0, d / w);
            roof.castShadow = true;
            roof.receiveShadow = true;
            house.add(roof);

            // Chimney
            const chimney = new THREE.Mesh(
                new THREE.BoxGeometry(0.45 * scale, 1.3 * scale, 0.45 * scale),
                new THREE.MeshStandardMaterial({ color: 0x7b3b2e, roughness: 0.9 })
            );
            chimney.position.set(w * 0.25, 0.25 + h + roofH * 0.45, -d * 0.15);
            chimney.castShadow = true;
            house.add(chimney);

            // Front Door + Porch Canopy
            const door = new THREE.Mesh(new THREE.BoxGeometry(1.0 * scale, 2.0 * scale, 0.1), doorMat);
            door.position.set(0, 0.25 + 1.0 * scale, d / 2 + 0.04);
            house.add(door);

            const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.8 * scale, 0.12 * scale, 0.9 * scale), roofMat);
            canopy.position.set(0, 0.25 + 2.2 * scale, d / 2 + 0.45 * scale);
            canopy.castShadow = true;
            house.add(canopy);

            // Windows (Ground floor + optional 2nd floor)
            const addWindow = (wx, wy, wz, ry = 0) => {
                const winGroup = new THREE.Group();
                const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1 * scale, 0.95 * scale, 0.08), frameMat);
                const pane = new THREE.Mesh(new THREE.BoxGeometry(0.92 * scale, 0.78 * scale, 0.1), glassMat);
                winGroup.add(frame);
                winGroup.add(pane);
                winGroup.position.set(wx, wy, wz);
                winGroup.rotation.y = ry;
                house.add(winGroup);
            };

            addWindow(-w * 0.28, 0.25 + 1.5 * scale, d / 2 + 0.03);
            addWindow(w * 0.28, 0.25 + 1.5 * scale, d / 2 + 0.03);
            addWindow(-w / 2 - 0.03, 0.25 + 1.5 * scale, 0, Math.PI / 2);
            addWindow(w / 2 + 0.03, 0.25 + 1.5 * scale, 0, Math.PI / 2);

            if (twoStory) {
                addWindow(-w * 0.28, 0.25 + 3.8 * scale, d / 2 + 0.03);
                addWindow(0, 0.25 + 3.8 * scale, d / 2 + 0.03);
                addWindow(w * 0.28, 0.25 + 3.8 * scale, d / 2 + 0.03);
            }

            house.position.set(x, 0, z);
            house.rotation.y = rotY;
            this.scene.add(house);
            this.envObjects.push(house);

            this.colliders.push({
                type: 'box',
                x, z, rotY,
                halfW: w / 2,
                halfD: d / 2,
                minY: 0,
                maxY: 0.25 + h + roofH * 0.85,
                label: 'house'
            });
        };

        const buildingLocations = [
            // North street
            { x: -41, z: -38, rot: Math.PI * 0.25, wall: 0xf2e8d5, roof: 0x9e3b2b, scale: 1.1, twoStory: false },
            { x: -28, z: -42, rot: 0, wall: 0xefe6d8, roof: 0x7b4b3a, scale: 1.0, twoStory: true },
            { x: -15, z: -42, rot: 0, wall: 0xe6eef2, roof: 0x3b4d63, scale: 1.15, twoStory: true },
            { x: -2, z: -43, rot: 0.05, wall: 0xf6efe4, roof: 0x6b4423, scale: 1.0, twoStory: false },
            { x: 14, z: -42, rot: -0.05, wall: 0xf4dfd0, roof: 0x8a4228, scale: 1.05, twoStory: false },
            { x: 28, z: -42, rot: 0, wall: 0xd9e4dc, roof: 0x3f5e4d, scale: 1.1, twoStory: true },
            // East street
            { x: 42, z: -36, rot: -Math.PI * 0.3, wall: 0xdce6d5, roof: 0x455a3b, scale: 1.1, twoStory: true },
            { x: 43, z: -18, rot: -Math.PI * 0.5, wall: 0xf3e8d9, roof: 0x8d4530, scale: 1.0, twoStory: false },
            { x: 43, z: 14, rot: -Math.PI * 0.5, wall: 0xf0e4ce, roof: 0x7d3a2c, scale: 1.05, twoStory: false },
            { x: 43, z: 27, rot: -Math.PI * 0.5, wall: 0xe4ebf0, roof: 0x36495c, scale: 1.1, twoStory: true },
            // South street
            { x: 40, z: 39, rot: -Math.PI * 0.78, wall: 0xe3e7ed, roof: 0x2f3e4e, scale: 1.15, twoStory: true },
            { x: 26, z: 42, rot: Math.PI, wall: 0xf4e4d4, roof: 0x91422e, scale: 1.0, twoStory: false },
            { x: 13, z: 42, rot: Math.PI, wall: 0xdbe4ea, roof: 0x394b59, scale: 1.1, twoStory: true },
            { x: -14, z: 42, rot: Math.PI, wall: 0xf5ebd6, roof: 0x5c4033, scale: 1.05, twoStory: false },
            { x: -27, z: 42, rot: Math.PI, wall: 0xe8efe5, roof: 0x466348, scale: 1.1, twoStory: true },
            // West street
            { x: -40, z: 38, rot: Math.PI * 0.75, wall: 0xf3e5d8, roof: 0xa04532, scale: 1.05, twoStory: false },
            { x: -42, z: 22, rot: Math.PI * 0.5, wall: 0xeee7dc, roof: 0x5e4332, scale: 1.05, twoStory: true },
            { x: -42, z: -18, rot: Math.PI * 0.5, wall: 0xe2e8ee, roof: 0x3b4d63, scale: 1.0, twoStory: false }
        ];
        buildingLocations.forEach(b => createHouse(b.x, b.z, b.rot, b.wall, b.roof, b.scale, b.twoStory));

        // Row of Shophouses (Kedai Deret) on East Street (x = 43, z = -7..+5)
        const shopColors = [0xf2e3d0, 0xe3ecf2, 0xf0dcd0, 0xe2ecde];
        const shopAwnings = [0xd94e34, 0x2b7de9, 0x2a9d8f, 0xe08e26];
        for (let s = 0; s < 4; s++) {
            const sz = -7 + s * 4.2;
            const shop = new THREE.Group();
            const sBody = new THREE.Mesh(
                new THREE.BoxGeometry(4.0, 6.2, 5.5),
                new THREE.MeshStandardMaterial({ color: shopColors[s], roughness: 0.8 })
            );
            sBody.position.y = 3.1;
            sBody.castShadow = true;
            sBody.receiveShadow = true;
            shop.add(sBody);

            const sRoof = new THREE.Mesh(
                new THREE.BoxGeometry(4.2, 0.3, 5.8),
                new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.7 })
            );
            sRoof.position.y = 6.35;
            shop.add(sRoof);

            const sGlass = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.1, 0.12), glassMat);
            sGlass.position.set(0, 1.2, 2.75);
            shop.add(sGlass);

            const sAwning = new THREE.Mesh(
                new THREE.BoxGeometry(3.9, 0.12, 1.4),
                new THREE.MeshStandardMaterial({ color: shopAwnings[s], roughness: 0.7 })
            );
            sAwning.position.set(0, 2.5, 3.3);
            sAwning.rotation.x = 0.2;
            shop.add(sAwning);

            [-1.0, 1.0].forEach(wx => {
                const upWin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 0.12), glassMat);
                upWin.position.set(wx, 4.4, 2.75);
                shop.add(upWin);
            });

            shop.position.set(43, 0, sz);
            shop.rotation.y = -Math.PI / 2;
            this.scene.add(shop);
            this.envObjects.push(shop);
            this.colliders.push({
                type: 'box',
                x: 43, z: sz, rotY: -Math.PI / 2,
                halfW: 2.0, halfD: 2.75, minY: 0, maxY: 6.5,
                label: 'building'
            });
        }

        // Community Hall Building (South-Center, x = 0, z = 44)
        const commHall = new THREE.Group();
        const chBody = new THREE.Mesh(
            new THREE.BoxGeometry(12.0, 4.4, 7.0),
            new THREE.MeshStandardMaterial({ color: 0xebe3d5, roughness: 0.78 })
        );
        chBody.position.y = 2.2;
        chBody.castShadow = true;
        chBody.receiveShadow = true;
        commHall.add(chBody);

        const chRoof = new THREE.Mesh(
            new THREE.ConeGeometry(8.6, 2.4, 4),
            new THREE.MeshStandardMaterial({ color: 0x7d3a2c, roughness: 0.75 })
        );
        chRoof.position.y = 5.55;
        chRoof.rotation.y = Math.PI / 4;
        chRoof.scale.set(1.0, 1.0, 7.4 / 12.4);
        chRoof.castShadow = true;
        commHall.add(chRoof);

        const chEntrance = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 0.15), glassMat);
        chEntrance.position.set(0, 1.3, 3.5);
        commHall.add(chEntrance);

        commHall.position.set(0, 0, 44);
        commHall.rotation.y = Math.PI;
        this.scene.add(commHall);
        this.envObjects.push(commHall);
        this.colliders.push({
            type: 'box',
            x: 0, z: 44, rotY: Math.PI,
            halfW: 6.0, halfD: 3.5, minY: 0, maxY: 6.7,
            label: 'building'
        });

        // Park Cafe / Clubhouse Building (West side outside road)
        const cafe = new THREE.Group();
        const cafeBody = new THREE.Mesh(
            new THREE.BoxGeometry(8.5, 3.6, 5.5),
            new THREE.MeshStandardMaterial({ color: 0xeae2d6, roughness: 0.75 })
        );
        cafeBody.position.y = 1.8;
        cafeBody.castShadow = true;
        cafeBody.receiveShadow = true;
        cafe.add(cafeBody);

        const cafeRoof = new THREE.Mesh(
            new THREE.BoxGeometry(9.2, 0.35, 6.2),
            new THREE.MeshStandardMaterial({ color: 0x2f3640, roughness: 0.6 })
        );
        cafeRoof.position.y = 3.75;
        cafeRoof.castShadow = true;
        cafe.add(cafeRoof);

        const awning = new THREE.Mesh(
            new THREE.BoxGeometry(7.2, 0.15, 1.8),
            new THREE.MeshStandardMaterial({ color: 0xd94e34, roughness: 0.7 })
        );
        awning.position.set(0, 2.55, 3.4);
        awning.rotation.x = 0.2;
        awning.castShadow = true;
        cafe.add(awning);

        const cafeGlass = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.0, 0.12), glassMat);
        cafeGlass.position.set(0, 1.25, 2.75);
        cafe.add(cafeGlass);

        cafe.position.set(-41, 0, 2);
        cafe.rotation.y = Math.PI / 2;
        this.scene.add(cafe);
        this.envObjects.push(cafe);
        this.colliders.push({
            type: 'box',
            x: -41, z: 2, rotY: Math.PI / 2,
            halfW: 4.4, halfD: 3.0, minY: 0, maxY: 4.0,
            label: 'building'
        });

        // Background Apartment & Office Blocks for Skyline Depth
        const aptColors = [0xd5dce3, 0xe8dfd1, 0xcfd8d3, 0xd8dfe6, 0xe4dcd2];
        const aptSpots = [
            { x: 0, z: -64, rot: 0, w: 16, h: 11.0, d: 8 },
            { x: -28, z: -65, rot: 0, w: 13, h: 13.5, d: 7.5 },
            { x: 28, z: -63, rot: 0, w: 14, h: 9.5, d: 7.5 },
            { x: 64, z: -26, rot: Math.PI / 2, w: 15, h: 12.5, d: 8 },
            { x: 64, z: -2, rot: Math.PI / 2, w: 18, h: 14.0, d: 8 },
            { x: 63, z: 24, rot: Math.PI / 2, w: 14, h: 10.0, d: 7.5 },
            { x: -64, z: -24, rot: Math.PI / 2, w: 14, h: 11.5, d: 7 },
            { x: -64, z: 6, rot: Math.PI / 2, w: 16, h: 13.0, d: 7.5 },
            { x: -24, z: 65, rot: 0, w: 15, h: 12.0, d: 7.5 },
            { x: 24, z: 64, rot: 0, w: 16, h: 10.5, d: 7.5 }
        ];
        aptSpots.forEach((a, idx) => {
            const apt = new THREE.Group();
            const mat = new THREE.MeshStandardMaterial({ color: aptColors[idx % aptColors.length], roughness: 0.85 });
            const block = new THREE.Mesh(new THREE.BoxGeometry(a.w, a.h, a.d), mat);
            block.position.y = a.h / 2;
            block.castShadow = true;
            block.receiveShadow = true;
            apt.add(block);

            // Window bands on front & back facades
            const floors = Math.floor(a.h / 2.6);
            for (let fl = 1; fl <= floors; fl++) {
                const wy = fl * 2.3 - 0.5;
                if (wy > a.h - 0.8) break;
                const bandF = new THREE.Mesh(new THREE.BoxGeometry(a.w * 0.84, 0.9, 0.12), glassMat);
                bandF.position.set(0, wy, a.d / 2 + 0.02);
                apt.add(bandF);
                const bandB = new THREE.Mesh(new THREE.BoxGeometry(a.w * 0.84, 0.9, 0.12), glassMat);
                bandB.position.set(0, wy, -a.d / 2 - 0.02);
                apt.add(bandB);
            }

            const trim = new THREE.Mesh(
                new THREE.BoxGeometry(a.w + 0.4, 0.4, a.d + 0.4),
                new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.7 })
            );
            trim.position.y = a.h + 0.2;
            apt.add(trim);

            apt.position.set(a.x, 0, a.z);
            apt.rotation.y = a.rot;
            this.scene.add(apt);
            this.envObjects.push(apt);
            this.colliders.push({
                type: 'box',
                x: a.x, z: a.z, rotY: a.rot,
                halfW: a.w / 2, halfD: a.d / 2, minY: 0, maxY: a.h + 0.4,
                label: 'building'
            });
        });

        // Park Wooden Gazebo / Pavilion (Southwest corner of park)
        const gazebo = new THREE.Group();
        const gazeboWood = new THREE.MeshStandardMaterial({ color: 0x6e4726, roughness: 0.8 });
        const gazeboDeck = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.5, 0.25, 8), gazeboWood);
        gazeboDeck.position.y = 0.125;
        gazeboDeck.receiveShadow = true;
        gazebo.add(gazeboDeck);

        for (let p = 0; p < 6; p++) {
            const pa = (p / 6) * Math.PI * 2;
            const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 8), gazeboWood);
            pillar.position.set(Math.cos(pa) * 2.0, 1.35, Math.sin(pa) * 2.0);
            pillar.castShadow = true;
            gazebo.add(pillar);
        }
        const gazeboRoof = new THREE.Mesh(
            new THREE.ConeGeometry(2.9, 1.5, 6),
            new THREE.MeshStandardMaterial({ color: 0x8b3a2b, roughness: 0.75 })
        );
        gazeboRoof.position.y = 3.25;
        gazeboRoof.castShadow = true;
        gazebo.add(gazeboRoof);
        gazebo.position.set(-15.5, 0, 15.5);
        this.scene.add(gazebo);
        this.envObjects.push(gazebo);
        this.colliders.push({ type: 'cylinder', x: -15.5, z: 15.5, radius: 2.3, minY: 0, maxY: 4.0, label: 'gazebo' });

        // 6. Children's Playground (Taman Permainan Kanak-Kanak at x=15, z=-15)
        const playground = new THREE.Group();
        playground.position.set(15.0, 0, -15.0);

        // Rubber Safety Mat & Border
        const pgMat = new THREE.Mesh(
            new THREE.BoxGeometry(8.5, 0.05, 8.5),
            new THREE.MeshStandardMaterial({ color: 0xc97b4b, roughness: 0.9 })
        );
        pgMat.position.y = 0.025;
        pgMat.receiveShadow = true;
        playground.add(pgMat);

        const metalRed = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.4, metalness: 0.3 });
        const metalBlue = new THREE.MeshStandardMaterial({ color: 0x2b7de9, roughness: 0.4, metalness: 0.3 });
        const plasticYellow = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.35 });
        const plasticGreen = new THREE.MeshStandardMaterial({ color: 0x2a9d8f, roughness: 0.45 });
        const chainMat = new THREE.MeshStandardMaterial({ color: 0xb0b8c1, roughness: 0.3, metalness: 0.8 });

        // 6a. Slide Tower (Gelongsor)
        const slideGroup = new THREE.Group();
        slideGroup.position.set(-2.0, 0.05, -1.6);
        [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].forEach(([px, pz]) => {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), metalBlue);
            post.position.set(px, 1.2, pz);
            post.castShadow = true;
            slideGroup.add(post);
        });
        const platform = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 1.3), plasticGreen);
        platform.position.y = 1.4;
        platform.castShadow = true;
        slideGroup.add(platform);

        const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.8, 4), metalRed);
        towerRoof.position.y = 2.8;
        towerRoof.rotation.y = Math.PI / 4;
        towerRoof.castShadow = true;
        slideGroup.add(towerRoof);

        // Slide Chute
        const chute = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 2.3), plasticYellow);
        chute.position.set(0, 0.78, 1.55);
        chute.rotation.x = 0.58;
        chute.castShadow = true;
        slideGroup.add(chute);

        // Ladder Steps
        for (let s = 0; s < 5; s++) {
            const step = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.14), plasticYellow);
            step.position.set(0, 0.25 + s * 0.26, -0.85 + s * 0.06);
            slideGroup.add(step);
        }
        playground.add(slideGroup);

        // 6b. Swing Set (Buaian)
        const swingGroup = new THREE.Group();
        swingGroup.position.set(1.9, 0.05, -1.5);
        const legGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.5, 8);
        [
            [-1.5, 0, -0.55, 0.22], [-1.5, 0, 0.55, -0.22],
            [1.5, 0, -0.55, 0.22], [1.5, 0, 0.55, -0.22]
        ].forEach(([lx, ly, lz, rx]) => {
            const leg = new THREE.Mesh(legGeo, metalRed);
            leg.position.set(lx, 1.2, lz);
            leg.rotation.x = rx;
            leg.castShadow = true;
            swingGroup.add(leg);
        });
        const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.2, 8), metalBlue);
        topBar.rotation.z = Math.PI / 2;
        topBar.position.y = 2.4;
        topBar.castShadow = true;
        swingGroup.add(topBar);

        [-0.65, 0.65].forEach(sx => {
            [-0.22, 0.22].forEach(cx => {
                const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.75, 6), chainMat);
                chain.position.set(sx + cx, 1.52, 0);
                swingGroup.add(chain);
            });
            const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.22), plasticYellow);
            seat.position.set(sx, 0.64, 0);
            seat.castShadow = true;
            swingGroup.add(seat);
        });
        playground.add(swingGroup);

        // 6c. Seesaw (Jongkang-jongket)
        const seesaw = new THREE.Group();
        seesaw.position.set(-1.6, 0.05, 2.1);
        const pivot = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 4), metalBlue);
        pivot.position.y = 0.25;
        pivot.rotation.y = Math.PI / 4;
        seesaw.add(pivot);

        const plank = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.32), plasticYellow);
        plank.position.y = 0.52;
        plank.rotation.z = 0.16;
        plank.castShadow = true;
        seesaw.add(plank);
        playground.add(seesaw);

        // 6d. Merry-Go-Round (Pusingan Kanak-Kanak)
        const spinner = new THREE.Group();
        spinner.position.set(1.9, 0.05, 2.0);
        const spinBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.15, 0.14, 20), plasticGreen);
        spinBase.position.y = 0.12;
        spinBase.castShadow = true;
        spinner.add(spinBase);

        const centerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 8), metalRed);
        centerPole.position.y = 0.55;
        spinner.add(centerPole);

        const handRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.035, 8, 20), plasticYellow);
        handRing.rotation.x = Math.PI / 2;
        handRing.position.y = 0.75;
        spinner.add(handRing);
        playground.add(spinner);

        this.scene.add(playground);
        this.envObjects.push(playground);

        // Colliders for Playground Equipment (around center x=15, z=-15)
        this.colliders.push({ type: 'box', x: 13.0, z: -16.6, rotY: 0, halfW: 0.85, halfD: 1.5, minY: 0, maxY: 3.2, label: 'playground' });
        this.colliders.push({ type: 'box', x: 16.9, z: -16.5, rotY: 0, halfW: 1.6, halfD: 0.7, minY: 0, maxY: 2.5, label: 'playground' });
        this.colliders.push({ type: 'box', x: 13.4, z: -12.9, rotY: 0, halfW: 1.4, halfD: 0.25, minY: 0, maxY: 0.9, label: 'playground' });
        this.colliders.push({ type: 'cylinder', x: 16.9, z: -13.0, radius: 1.15, minY: 0, maxY: 1.0, label: 'playground' });

        // Park Benches near Playground
        const createBench = (bx, bz, rotY) => {
            const bench = new THREE.Group();
            const bWood = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.8 });
            const bIron = new THREE.MeshStandardMaterial({ color: 0x2c3035, roughness: 0.6 });
            const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.07, 0.48), bWood);
            seat.position.y = 0.45;
            seat.castShadow = true;
            bench.add(seat);
            const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 0.06), bWood);
            back.position.set(0, 0.72, -0.22);
            back.rotation.x = -0.15;
            back.castShadow = true;
            bench.add(back);
            [-0.65, 0.65].forEach(lx => {
                const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.44), bIron);
                leg.position.set(lx, 0.225, 0);
                bench.add(leg);
            });
            bench.position.set(bx, 0, bz);
            bench.rotation.y = rotY;
            this.scene.add(bench);
            this.envObjects.push(bench);
        };
        createBench(9.5, -15.0, Math.PI / 2);
        createBench(15.0, -9.5, 0);

        // 7. Realistic Multi-Canopy Trees (Avoiding houses, cafe & playground)
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.9 });
        const leafMats = [
            new THREE.MeshStandardMaterial({ color: 0x2d5a27, roughness: 0.85 }),
            new THREE.MeshStandardMaterial({ color: 0x3b7030, roughness: 0.85 }),
            new THREE.MeshStandardMaterial({ color: 0x4b7f36, roughness: 0.85 })
        ];

        const createTree = (x, z, scale = 1.0) => {
            const group = new THREE.Group();
            const trunkH = 2.6 * scale;
            const trunkGeo = new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, trunkH, 8);
            const trunk = new THREE.Mesh(trunkGeo, trunkMat);
            trunk.position.y = trunkH / 2;
            trunk.castShadow = true;
            trunk.receiveShadow = true;
            group.add(trunk);

            const mat = leafMats[Math.floor(Math.abs(x + z)) % leafMats.length];
            const puffs = [
                { pos: [0, trunkH + 1.0 * scale, 0], r: 1.5 * scale },
                { pos: [0.8 * scale, trunkH + 0.5 * scale, 0.4 * scale], r: 1.1 * scale },
                { pos: [-0.7 * scale, trunkH + 0.6 * scale, -0.4 * scale], r: 1.15 * scale },
                { pos: [0.2 * scale, trunkH + 0.4 * scale, -0.7 * scale], r: 1.05 * scale },
                { pos: [-0.3 * scale, trunkH + 1.7 * scale, 0.2 * scale], r: 1.0 * scale }
            ];
            puffs.forEach(p => {
                const canopyGeo = new THREE.IcosahedronGeometry(p.r, 1);
                const canopy = new THREE.Mesh(canopyGeo, mat);
                canopy.position.set(...p.pos);
                canopy.castShadow = true;
                canopy.receiveShadow = true;
                group.add(canopy);
            });

            group.position.set(x, 0, z);
            group.rotation.y = (x * 0.7 + z * 0.3) % (Math.PI * 2);
            this.scene.add(group);
            this.envObjects.push(group);

            // Trunk & Canopy colliders
            this.colliders.push({ type: 'cylinder', x, z, radius: 0.28 * scale, minY: 0, maxY: trunkH, label: 'tree' });
            this.colliders.push({ type: 'cylinder', x, z, radius: 1.55 * scale, minY: trunkH * 0.9, maxY: trunkH + 2.3 * scale, label: 'tree' });
        };

        const isNearStructure = (tx, tz) => {
            if (Math.hypot(tx - 15, tz + 15) < 8.5) return true;
            if (Math.hypot(tx + 41, tz - 2) < 8.5) return true;
            if (Math.hypot(tx, tz - 44) < 10.0) return true;
            if (tx > 35 && tx < 50 && tz > -12 && tz < 10) return true;
            // Keep walkways & road clear of trees
            if (Math.abs(Math.abs(tx) - 23) < 2.6 || Math.abs(Math.abs(tz) - 23) < 2.6) return true;
            if (Math.abs(Math.abs(tx) - 33) < 4.5 || Math.abs(Math.abs(tz) - 33) < 4.5) return true;
            if (Math.abs(tx) < 2.5 || Math.abs(tz) < 2.5) return true;
            return buildingLocations.some(b => Math.hypot(tx - b.x, tz - b.z) < 7.5);
        };

        for (let i = 0; i < 64; i++) {
            const angle = (i / 64) * Math.PI * 2 + (i % 3) * 0.08;
            const dist = 26 + (i % 6) * 8.5;
            const tx = Math.cos(angle) * dist;
            const tz = Math.sin(angle) * dist;
            if (isNearStructure(tx, tz)) continue;
            const tScale = 0.85 + (i % 4) * 0.3;
            createTree(tx, tz, tScale);
        }

        // 8. Park Wooden Fence Perimeter (with walkway openings at x=0 and z=0)
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.85 });
        const postGeo = new THREE.BoxGeometry(0.14, 0.9, 0.14);
        const railGeoX = new THREE.BoxGeometry(4.0, 0.08, 0.06);
        const railGeoZ = new THREE.BoxGeometry(0.06, 0.08, 4.0);

        for (let pos = -20; pos <= 20; pos += 4) {
            [-20, 20].forEach(zSide => {
                const post = new THREE.Mesh(postGeo, woodMat);
                post.position.set(pos, 0.45, zSide);
                post.castShadow = true;
                this.scene.add(post);
                this.envObjects.push(post);

                // Leave 4m gate opening at center (pos === -4 or pos === 0)
                if (pos < 20 && pos !== -4 && pos !== 0) {
                    const rail = new THREE.Mesh(railGeoX, woodMat);
                    rail.position.set(pos + 2, 0.7, zSide);
                    rail.castShadow = true;
                    this.scene.add(rail);
                    this.envObjects.push(rail);
                    this.colliders.push({ type: 'box', x: pos + 2, z: zSide, rotY: 0, halfW: 2.0, halfD: 0.08, minY: 0, maxY: 0.9, label: 'fence' });
                }
            });

            [-20, 20].forEach(xSide => {
                if (Math.abs(pos) < 20) {
                    const post = new THREE.Mesh(postGeo, woodMat);
                    post.position.set(xSide, 0.45, pos);
                    post.castShadow = true;
                    this.scene.add(post);
                    this.envObjects.push(post);
                }
                if (pos < 20 && pos !== -4 && pos !== 0) {
                    const rail = new THREE.Mesh(railGeoZ, woodMat);
                    rail.position.set(xSide, 0.7, pos + 2);
                    rail.castShadow = true;
                    this.scene.add(rail);
                    this.envObjects.push(rail);
                    this.colliders.push({ type: 'box', x: xSide, z: pos + 2, rotY: 0, halfW: 0.08, halfD: 2.0, minY: 0, maxY: 0.9, label: 'fence' });
                }
            });
        }

        // 7. Fluffy Daytime Clouds
        const cloudMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 1.0,
            metalness: 0.0,
            transparent: true,
            opacity: 0.92
        });
        for (let c = 0; c < 12; c++) {
            const cloud = new THREE.Group();
            const angle = (c / 12) * Math.PI * 2;
            const dist = 45 + (c % 3) * 28;
            for (let p = 0; p < 4; p++) {
                const puffGeo = new THREE.SphereGeometry(2.8 + (p % 2) * 1.4, 12, 10);
                const puff = new THREE.Mesh(puffGeo, cloudMat);
                puff.position.set((p - 1.5) * 2.6, (p % 2) * 0.9, ((p + c) % 2 - 0.5) * 1.8);
                puff.scale.set(1.4, 0.7, 1.1);
                cloud.add(puff);
            }
            cloud.position.set(Math.cos(angle) * dist, 34 + (c % 4) * 5, Math.sin(angle) * dist);
            this.scene.add(cloud);
            this.envObjects.push(cloud);
        }

        // 10. Animated Pedestrians Walking Along Park Walkways
        const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.7 });
        const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2b3a4a, roughness: 0.85 });
        const shirtColors = [0xe63946, 0x2a9d8f, 0xf4a261, 0x457b9d, 0xe9c46a, 0x9b5de5, 0xffffff];

        const createPedestrian = (waypoints, startIdx, speed, shirtHex) => {
            const ped = new THREE.Group();
            const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.75 });

            const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.22), shirtMat);
            torso.position.y = 1.05;
            torso.castShadow = true;
            ped.add(torso);

            const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), skinMat);
            head.position.y = 1.48;
            head.castShadow = true;
            ped.add(head);

            const makeLimb = (w, h, d, mat, yOffset) => {
                const pivot = new THREE.Group();
                const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
                mesh.position.y = yOffset;
                mesh.castShadow = true;
                pivot.add(mesh);
                return pivot;
            };

            const leftArm = makeLimb(0.11, 0.48, 0.11, shirtMat, -0.22);
            leftArm.position.set(-0.26, 1.28, 0);
            ped.add(leftArm);

            const rightArm = makeLimb(0.11, 0.48, 0.11, shirtMat, -0.22);
            rightArm.position.set(0.26, 1.28, 0);
            ped.add(rightArm);

            const leftLeg = makeLimb(0.14, 0.74, 0.14, pantsMat, -0.37);
            leftLeg.position.set(-0.1, 0.76, 0);
            ped.add(leftLeg);

            const rightLeg = makeLimb(0.14, 0.74, 0.14, pantsMat, -0.37);
            rightLeg.position.set(0.1, 0.76, 0);
            ped.add(rightLeg);

            const startPt = waypoints[startIdx % waypoints.length];
            ped.position.set(startPt[0], 0, startPt[1]);
            this.scene.add(ped);
            this.envObjects.push(ped);

            const collider = {
                type: 'cylinder',
                x: startPt[0],
                z: startPt[1],
                radius: 0.25,
                minY: 0,
                maxY: 1.65,
                label: 'pedestrian'
            };
            this.colliders.push(collider);

            this.pedestrians.push({
                group: ped,
                leftArm, rightArm, leftLeg, rightLeg,
                waypoints,
                targetIdx: (startIdx + 1) % waypoints.length,
                speed,
                walkPhase: Math.random() * Math.PI * 2,
                collider
            });
        };

        const innerLoopCW = [[-23, -23], [23, -23], [23, 23], [-23, 23]];
        const innerLoopCCW = [[-23, -23], [-23, 23], [23, 23], [23, -23]];
        const outerLoopCW = [[-29.8, -29.8], [29.8, -29.8], [29.8, 29.8], [-29.8, 29.8]];
        const crossWalkPath = [[0, -23], [0, 23]];

        createPedestrian(innerLoopCW, 0, 1.25, shirtColors[0]);
        createPedestrian(innerLoopCW, 2, 1.35, shirtColors[1]);
        createPedestrian(innerLoopCCW, 1, 1.15, shirtColors[2]);
        createPedestrian(innerLoopCCW, 3, 1.40, shirtColors[3]);
        createPedestrian(outerLoopCW, 0, 1.30, shirtColors[4]);
        createPedestrian(outerLoopCW, 2, 1.20, shirtColors[5]);
        createPedestrian(crossWalkPath, 0, 1.15, shirtColors[6]);

        // 11. Animated Birds Flying & Soaring in the Sky
        const birdBodyMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.7 });
        const birdWingMat = new THREE.MeshStandardMaterial({ color: 0x566176, roughness: 0.7, side: THREE.DoubleSide });
        const beakMat = new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.5 });

        for (let b = 0; b < 16; b++) {
            const bird = new THREE.Group();

            const body = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 6), birdBodyMat);
            body.rotation.x = Math.PI / 2;
            bird.add(body);

            const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 5), beakMat);
            beak.rotation.x = Math.PI / 2;
            beak.position.z = 0.26;
            bird.add(beak);

            const leftWingPivot = new THREE.Group();
            const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, 0.18), birdWingMat);
            leftWing.position.x = -0.22;
            leftWingPivot.add(leftWing);
            bird.add(leftWingPivot);

            const rightWingPivot = new THREE.Group();
            const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, 0.18), birdWingMat);
            rightWing.position.x = 0.22;
            rightWingPivot.add(rightWing);
            bird.add(rightWingPivot);

            const flockCenter = b < 8 ? [0, 0] : [18, -14];
            const orbitR = 14 + (b % 5) * 6.5;
            const orbitAngle = (b / 8) * Math.PI * 2;
            const baseY = 10 + (b % 5) * 3.2;

            bird.position.set(
                flockCenter[0] + Math.cos(orbitAngle) * orbitR,
                baseY,
                flockCenter[1] + Math.sin(orbitAngle) * orbitR
            );
            this.scene.add(bird);
            this.envObjects.push(bird);

            this.birds.push({
                group: bird,
                leftWingPivot,
                rightWingPivot,
                centerX: flockCenter[0],
                centerZ: flockCenter[1],
                radius: orbitR,
                angle: orbitAngle,
                angularSpeed: (b % 2 === 0 ? 1 : -1) * (0.22 + (b % 4) * 0.06),
                baseY,
                bobPhase: b * 1.1,
                flapPhase: b * 0.9,
                flapSpeed: 9.0 + (b % 3) * 2.0
            });
        }
    }

    update(delta) {
        if (delta <= 0) return;

        // Update Pedestrians
        for (let i = 0; i < this.pedestrians.length; i++) {
            const p = this.pedestrians[i];
            const target = p.waypoints[p.targetIdx];
            const dx = target[0] - p.group.position.x;
            const dz = target[1] - p.group.position.z;
            const dist = Math.hypot(dx, dz);

            if (dist < 0.25) {
                p.targetIdx = (p.targetIdx + 1) % p.waypoints.length;
            } else {
                const step = Math.min(dist, p.speed * delta);
                p.group.position.x += (dx / dist) * step;
                p.group.position.z += (dz / dist) * step;
                p.group.rotation.y = Math.atan2(dx, dz);

                p.walkPhase += delta * p.speed * 5.2;
                const swing = Math.sin(p.walkPhase) * 0.55;
                p.leftLeg.rotation.x = swing;
                p.rightLeg.rotation.x = -swing;
                p.leftArm.rotation.x = -swing * 0.75;
                p.rightArm.rotation.x = swing * 0.75;
                p.group.position.y = Math.abs(Math.sin(p.walkPhase)) * 0.035;

                if (p.collider) {
                    p.collider.x = p.group.position.x;
                    p.collider.z = p.group.position.z;
                }
            }
        }

        // Update Flying Birds
        for (let i = 0; i < this.birds.length; i++) {
            const b = this.birds[i];
            b.angle += b.angularSpeed * delta;
            b.bobPhase += delta * 1.4;
            b.flapPhase += delta * b.flapSpeed;

            const nx = b.centerX + Math.cos(b.angle) * b.radius;
            const nz = b.centerZ + Math.sin(b.angle) * b.radius;
            const ny = b.baseY + Math.sin(b.bobPhase) * 0.85;

            const dx = nx - b.group.position.x;
            const dz = nz - b.group.position.z;
            b.group.position.set(nx, ny, nz);

            if (Math.hypot(dx, dz) > 0.0001) {
                b.group.rotation.y = Math.atan2(dx, dz);
            }
            // Bank slightly into the turn
            b.group.rotation.z = b.angularSpeed > 0 ? -0.22 : 0.22;

            // Wing flap animation
            const flap = Math.sin(b.flapPhase) * 0.55;
            b.leftWingPivot.rotation.z = flap;
            b.rightWingPivot.rotation.z = -flap;
        }
    }
}
