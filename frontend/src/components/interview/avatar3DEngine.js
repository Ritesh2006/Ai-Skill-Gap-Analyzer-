import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  OCULUS_VISEMES,
  expSmooth,
  sampleWord3DViseme,
} from './viseme3D';
import { patchMetaHumanMaterials } from './metaHumanMaterials';

const BONE_NAMES_MIXAMO = [
  'Spine',
  'Spine1',
  'Spine2',
  'Neck',
  'Head',
  'LeftShoulder',
  'RightShoulder',
  'LeftArm',
  'RightArm',
];

const ARKIT_CONTROL_SHAPES = [
  'jawOpen',
  'mouthFunnel',
  'mouthPucker',
  'mouthClose',
  'mouthStretchLeft',
  'mouthStretchRight',
  'mouthPressLeft',
  'mouthPressRight',
  'mouthLowerDownLeft',
  'mouthLowerDownRight',
  'mouthSmile',
  'mouthSmileLeft',
  'mouthSmileRight',
  'cheekSquintLeft',
  'cheekSquintRight',
  'eyeBlinkLeft',
  'eyeBlinkRight',
  'browInnerUp',
  'browOuterUpLeft',
  'browOuterUpRight',
  'browDownLeft',
  'browDownRight',
  'eyeLookUpLeft',
  'eyeLookUpRight',
  'eyeLookDownLeft',
  'eyeLookDownRight',
  'eyeLookInLeft',
  'eyeLookInRight',
  'eyeLookOutLeft',
  'eyeLookOutRight',
];

const createStudioBackdropTexture = (accentHex = '#F43F5E') => {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Rich warm-obsidian beauty studio backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#0E1019');
  bg.addColorStop(0.52, '#171928');
  bg.addColorStop(1, '#090A10');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Soft studio beauty bokeh wash behind head/shoulders
  const glow = ctx.createRadialGradient(256, 200, 10, 256, 200, 255);
  glow.addColorStop(0, `${accentHex}38`);
  glow.addColorStop(0.45, 'rgba(244, 114, 182, 0.08)');
  glow.addColorStop(1, 'rgba(9, 10, 16, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

/**
 * Upgrades Avaturn GLB PBR materials with physical corneal sparkle,
 * subsurface-like skin sheen, matte beauty roughness floor, and silky hair.
 */
const upgradeAvaturnBeautyMaterials = (root) => {
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((mat, slotIdx) => {
      if (!mat) return;
      const name = (mat.name || '').toLowerCase();

      let phys = mat;
      if (!mat.isMeshPhysicalMaterial && mat.isMeshStandardMaterial) {
        phys = new THREE.MeshPhysicalMaterial();
        phys.copy(mat);
        phys.name = mat.name;
        if (Array.isArray(obj.material)) obj.material[slotIdx] = phys;
        else obj.material = phys;
      }

      if (name === 'eyes') {
        // Real glossy wet cornea catchlight
        phys.metalness = 0.0;
        phys.roughness = 0.04;
        phys.clearcoat = 1.0;
        phys.clearcoatRoughness = 0.02;
        phys.envMapIntensity = 1.45;
      } else if (name === 'head' || name === 'body') {
        // Soft velvety skin subsurface-like sheen
        phys.metalness = 0.0;
        phys.roughness = 0.54;
        phys.specularIntensity = 0.42;
        phys.sheen = 0.28;
        phys.sheenRoughness = 0.65;
        phys.sheenColor = new THREE.Color('#FFBFA8');
        phys.side = THREE.DoubleSide;
      } else if (name.includes('hair')) {
        // Silky anisotropic-style studio hair highlights
        phys.metalness = 0.0;
        phys.roughness = 0.46;
        phys.sheen = 0.58;
        phys.sheenRoughness = 0.42;
        phys.sheenColor = new THREE.Color('#FFF1E6');
        phys.side = THREE.DoubleSide;
        if (name.includes('hair_1')) {
          phys.transparent = true;
          phys.depthWrite = false;
          phys.alphaTest = 0.05;
        }
      } else if (name === 'eyelash' || name === 'eyeao') {
        phys.metalness = 0.0;
        phys.roughness = 0.5;
        phys.side = THREE.DoubleSide;
        phys.depthWrite = false;
      } else if (name.includes('teeth')) {
        phys.metalness = 0.0;
        phys.roughness = 0.24;
        phys.clearcoat = 0.4;
      } else if (name.includes('look')) {
        // Tailored blazer fabric & silk blouse sheen
        phys.metalness = 0.0;
        phys.roughness = 0.72;
        phys.sheen = 0.32;
        phys.sheenRoughness = 0.75;
        phys.sheenColor = new THREE.Color('#E2E8F0');
        phys.side = THREE.DoubleSide;
      }
      phys.needsUpdate = true;
    });
  });
};

export class InterviewAvatar3DController {
  constructor(canvas, onLoadingState) {
    this.canvas = canvas;
    this.onLoadingState = onLoadingState;
    this.disposed = false;
    this.loadSequence = 0;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, 0.05, 25);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.roomEnvTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.roomEnvTex;
    this.scene.environmentIntensity = 0.56;
    pmrem.dispose();

    // Warm Beauty-Dish Key + Soft Peach Fill + Sculpting Hair Rim Light
    this.hemiLight = new THREE.HemisphereLight('#FFF5EE', '#1E2436', 0.78);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF3E6', 1.42);
    this.keyLight.position.set(1.05, 2.22, 1.88);
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight('#FDE8F3', 0.66);
    this.fillLight.position.set(-1.35, 1.62, 1.42);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight('#F43F5E', 0.85);
    this.rimLight.position.set(-1.05, 2.1, -1.35);
    this.scene.add(this.rimLight);

    this.backdropTex = createStudioBackdropTexture('#F43F5E');
    this.backdropGeo = new THREE.PlaneGeometry(5.5, 3.6);
    this.backdropMat = new THREE.MeshBasicMaterial({
      map: this.backdropTex,
      depthWrite: false,
    });
    this.backdropMesh = new THREE.Mesh(this.backdropGeo, this.backdropMat);
    this.backdropMesh.position.set(0, 1.5, -1.25);
    this.scene.add(this.backdropMesh);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 0.42;
    this.controls.maxDistance = 1.35;
    this.controls.minAzimuthAngle = -0.58;
    this.controls.maxAzimuthAngle = 0.58;
    this.controls.minPolarAngle = 1.18;
    this.controls.maxPolarAngle = 1.76;

    this.cameraLerpActive = false;
    this.desiredCamPos = new THREE.Vector3(0, 1.6, 0.84);
    this.desiredTargetPos = new THREE.Vector3(0, 1.58, 0.05);

    this.controls.addEventListener('start', () => {
      this.cameraLerpActive = false;
    });

    this.draco = new DRACOLoader();
    this.draco.setDecoderPath('/draco/');
    this.loader = new GLTFLoader();
    this.loader.setDRACOLoader(this.draco);

    this.currentModel = null;
    this.activeRigType = 'avaturn';
    this.hasOculusVisemes = true;
    this.morphMap = {};
    this.bones = {};
    this.restQuats = {};
    this.eyeCenter = new THREE.Vector3(0, 1.66, 0.04);
    this.cameraPreset = 'desk';
    this.pointerNDC = { x: 0, y: 0 };

    this.targetMorphs = {};
    this.currentMorphs = {};
    this.sampledViseme = {};
    [...OCULUS_VISEMES, ...ARKIT_CONTROL_SHAPES].forEach((k) => {
      this.targetMorphs[k] = 0;
      this.currentMorphs[k] = 0;
    });

    this.rigKinematics = {
      headPitch: 0,
      headYaw: 0,
      headRoll: 0,
      neckPitch: 0,
      neckYaw: 0,
      spineBreath: 0,
      spineLean: 0,
      gazeX: 0,
      gazeY: 0,
      smile: 0.24,
      browUp: 0.08,
      browDown: 0,
      blink: 0,
    };

    this.blinkCtrl = {
      active: false,
      startAt: 0,
      nextAt: performance.now() + 2000,
      doubleQueued: false,
    };

    this.saccadeCtrl = {
      x: 0,
      y: 0,
      nextAt: performance.now() + 1800,
    };

    this._tmpEuler = new THREE.Euler();
    this._tmpQuat = new THREE.Quaternion();
  }

  setPointerNormalized(nx, ny) {
    this.pointerNDC.x = Math.max(-1, Math.min(1, nx));
    this.pointerNDC.y = Math.max(-1, Math.min(1, ny));
  }

  resize(width, height) {
    if (this.disposed || width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  setCameraPreset(preset = 'desk', instant = false) {
    this.cameraPreset = preset;
    const ec = this.eyeCenter;

    if (preset === 'portrait') {
      this.desiredTargetPos.set(ec.x, ec.y - 0.015, ec.z);
      this.desiredCamPos.set(ec.x, ec.y - 0.01, ec.z + 0.56);
    } else if (preset === 'angle') {
      this.desiredTargetPos.set(ec.x, ec.y - 0.045, ec.z);
      this.desiredCamPos.set(ec.x + 0.22, ec.y - 0.03, ec.z + 0.78);
    } else {
      // 'desk': balanced chest-up glamour/executive framing
      this.desiredTargetPos.set(ec.x, ec.y - 0.055, ec.z);
      this.desiredCamPos.set(ec.x, ec.y - 0.045, ec.z + 0.84);
    }

    if (instant) {
      this.camera.position.copy(this.desiredCamPos);
      this.controls.target.copy(this.desiredTargetPos);
      this.controls.update();
      this.cameraLerpActive = false;
    } else {
      this.cameraLerpActive = true;
    }
  }

  _clearCurrentModel() {
    if (!this.currentModel) return;
    this.scene.remove(this.currentModel);
    this.currentModel.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose?.();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!m) return;
          Object.values(m).forEach((val) => {
            if (val && val.isTexture) val.dispose();
          });
          m.dispose?.();
        });
      }
    });
    this.currentModel = null;
    this.morphMap = {};
    this.bones = {};
    this.restQuats = {};
  }

  async loadPersona(persona) {
    const seq = ++this.loadSequence;
    if (this.onLoadingState) this.onLoadingState({ loading: true, progress: 0 });

    if (persona.accentColor) {
      this.rimLight.color.set(persona.accentColor);
      const nextTex = createStudioBackdropTexture(persona.accentColor);
      this.backdropMat.map = nextTex;
      this.backdropMat.needsUpdate = true;
      this.backdropTex?.dispose?.();
      this.backdropTex = nextTex;
    }

    const [gltf, mapping] = await Promise.all([
      new Promise((resolve, reject) => {
        this.loader.load(
          persona.modelUrl,
          resolve,
          (xhr) => {
            if (seq === this.loadSequence && this.onLoadingState && xhr.total > 0) {
              this.onLoadingState({
                loading: true,
                progress: Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)),
              });
            }
          },
          reject
        );
      }),
      persona.mappingUrl
        ? fetch(persona.mappingUrl)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
        : Promise.resolve(null),
    ]);

    if (this.disposed || seq !== this.loadSequence) return;

    this._clearCurrentModel();

    const root = gltf.scene;
    this.activeRigType = persona.rigType || 'avaturn';

    if (this.activeRigType === 'metahuman' && mapping) {
      patchMetaHumanMaterials(root, mapping, persona.baseUrl || '/models/ada/');
    } else {
      upgradeAvaturnBeautyMaterials(root);
    }

    const boneByName = {};
    root.traverse((obj) => {
      if (obj.isBone || obj.type === 'Bone' || obj.name) {
        if (!boneByName[obj.name]) boneByName[obj.name] = obj;
      }
      if (obj.isMesh) {
        obj.frustumCulled = false;
        if (obj.morphTargetDictionary && obj.morphTargetInfluences) {
          Object.entries(obj.morphTargetDictionary).forEach(([shapeName, idx]) => {
            if (!this.morphMap[shapeName]) this.morphMap[shapeName] = [];
            this.morphMap[shapeName].push({
              influences: obj.morphTargetInfluences,
              idx,
            });
          });
        }
      }
    });

    this.hasOculusVisemes = Boolean(this.morphMap.viseme_aa);

    if (this.activeRigType === 'avaturn') {
      // Relax Avaturn arms smoothly downward alongside blazer hips
      const armL = boneByName.LeftArm;
      const armR = boneByName.RightArm;
      const faL = boneByName.LeftForeArm;
      const faR = boneByName.RightForeArm;
      if (armL) armL.rotateX(1.12);
      if (armR) armR.rotateX(1.12);
      if (faL) faL.rotateX(-0.22);
      if (faR) faR.rotateX(-0.22);
    }

    this.scene.add(root);
    root.updateMatrixWorld(true);
    this.currentModel = root;

    if (this.activeRigType === 'metahuman') {
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const eyeY = box.min.y + size.y * 0.90;
      this.eyeCenter.set(center.x, eyeY, center.z + 0.08);
      // Pivot MetaHuman root gently at feet/base only if hair is unskinned
      this.restQuats.__root = root.quaternion.clone();
    } else {
      BONE_NAMES_MIXAMO.forEach((bName) => {
        const bone = boneByName[bName];
        if (bone) {
          this.bones[bName] = bone;
          this.restQuats[bName] = bone.quaternion.clone();
        }
      });

      const le = boneByName.LeftEye;
      const re = boneByName.RightEye;
      if (le && re) {
        const lv = new THREE.Vector3();
        const rv = new THREE.Vector3();
        le.getWorldPosition(lv);
        re.getWorldPosition(rv);
        this.eyeCenter.copy(lv).add(rv).multiplyScalar(0.5);
      }
    }

    this.backdropMesh.position.set(0, this.eyeCenter.y - 0.12, -1.25);
    this.setCameraPreset(this.cameraPreset, true);

    if (this.onLoadingState) this.onLoadingState({ loading: false, progress: 100 });
  }

  _setMorphValue(shapeName, value) {
    const targets = this.morphMap[shapeName];
    if (!targets) return;
    for (let i = 0; i < targets.length; i++) {
      targets[i].influences[targets[i].idx] = value;
    }
  }

  _applyBoneOffset(boneName, rx = 0, ry = 0, rz = 0) {
    const bone = this.bones[boneName];
    const rest = this.restQuats[boneName];
    if (!bone || !rest) return;
    this._tmpEuler.set(rx, ry, rz, 'XYZ');
    this._tmpQuat.setFromEuler(this._tmpEuler);
    bone.quaternion.copy(rest).multiply(this._tmpQuat);
  }

  updateFrame(now, dtMs, liveState, speechTrack, eqBarRefs) {
    if (this.disposed) return;

    const tSec = now * 0.001;
    const {
      interviewerState: state,
      candidateSpeaking: userSpeaking,
      speechPaused: isPaused,
      spokenText: curText,
    } = liveState;

    if (this.cameraLerpActive) {
      const alpha = 1 - Math.exp(-dtMs / 160);
      this.camera.position.lerp(this.desiredCamPos, alpha);
      this.controls.target.lerp(this.desiredTargetPos, alpha);
      if (this.camera.position.distanceTo(this.desiredCamPos) < 0.002) {
        this.cameraLerpActive = false;
      }
    }
    this.controls.update();

    if (!this.currentModel) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Blink scheduler
    if (!this.blinkCtrl.active && now >= this.blinkCtrl.nextAt) {
      this.blinkCtrl.active = true;
      this.blinkCtrl.startAt = now;
    }

    let targetBlink = 0;
    if (this.blinkCtrl.active) {
      const be = now - this.blinkCtrl.startAt;
      if (be < 55) targetBlink = be / 55;
      else if (be < 85) targetBlink = 1;
      else if (be < 170) targetBlink = 1 - (be - 85) / 85;
      else {
        this.blinkCtrl.active = false;
        targetBlink = 0;
        if (!this.blinkCtrl.doubleQueued && Math.random() < 0.14) {
          this.blinkCtrl.doubleQueued = true;
          this.blinkCtrl.nextAt = now + 180;
        } else {
          this.blinkCtrl.doubleQueued = false;
          const gapBase = state === 'THINKING' ? 2100 : state === 'SPEAKING' ? 2700 : 3300;
          this.blinkCtrl.nextAt = now + gapBase + Math.random() * 1900;
        }
      }
    }

    if (now >= this.saccadeCtrl.nextAt) {
      this.saccadeCtrl.x = (Math.random() - 0.5) * 0.12;
      this.saccadeCtrl.y = (Math.random() - 0.5) * 0.07;
      this.saccadeCtrl.nextAt = now + 1800 + Math.random() * 2000;
    }

    let tGazeX = this.pointerNDC.x * 0.22 + this.saccadeCtrl.x;
    let tGazeY = this.pointerNDC.y * 0.16 + this.saccadeCtrl.y;

    for (let i = 0; i < OCULUS_VISEMES.length; i++) {
      this.targetMorphs[OCULUS_VISEMES[i]] = 0;
    }
    this.targetMorphs.jawOpen = 0;
    this.targetMorphs.mouthFunnel = 0;
    this.targetMorphs.mouthPucker = 0;
    this.targetMorphs.mouthClose = 0;
    this.targetMorphs.mouthStretchLeft = 0;
    this.targetMorphs.mouthStretchRight = 0;
    this.targetMorphs.mouthPressLeft = 0;
    this.targetMorphs.mouthPressRight = 0;
    this.targetMorphs.mouthLowerDownLeft = 0;
    this.targetMorphs.mouthLowerDownRight = 0;

    let tSmile = 0.28;
    let tBrowUp = 0.08;
    let tBrowDown = 0;
    let tHeadPitch = 0;
    let tHeadYaw = this.pointerNDC.x * 0.045;
    let tHeadRoll = 0;
    let tNeckPitch = 0;
    let tNeckYaw = this.pointerNDC.x * 0.025;
    const tSpineBreath = Math.sin(tSec * 1.45) * 0.015;
    let tSpineLean = 0;

    if (state === 'SPEAKING') {
      const isQuestion = speechTrack.isQuestion || /\?\s*$/.test(curText);
      const warmGreeting = /\b(hello|hi|welcome|great|excellent|nice|pleasure|wonderful|good)\b/i.test(curText);

      if (!isPaused && speechTrack.timeline) {
        const elapsedWord = now - speechTrack.wordStartAt;
        if (elapsedWord <= speechTrack.durationMs * 1.05) {
          sampleWord3DViseme(
            speechTrack.timeline,
            elapsedWord / speechTrack.durationMs,
            this.sampledViseme
          );
          if (this.hasOculusVisemes) {
            for (let i = 0; i < OCULUS_VISEMES.length; i++) {
              const vk = OCULUS_VISEMES[i];
              this.targetMorphs[vk] = this.sampledViseme[vk] || 0;
            }
            this.targetMorphs.jawOpen = (this.sampledViseme.jawOpen || 0) * 0.45;
            this.targetMorphs.mouthFunnel = (this.sampledViseme.mouthFunnel || 0) * 0.65;
            this.targetMorphs.mouthPucker = (this.sampledViseme.mouthPucker || 0) * 0.65;
          } else {
            // Pure ARKit 51 lip-sync for Unreal MetaHuman Ada
            const jw = this.sampledViseme.jawOpen || 0;
            const st = this.sampledViseme.mouthStretch || 0;
            const cl = this.sampledViseme.mouthClose || 0;
            this.targetMorphs.jawOpen = jw * 0.85;
            this.targetMorphs.mouthFunnel = this.sampledViseme.mouthFunnel || 0;
            this.targetMorphs.mouthPucker = this.sampledViseme.mouthPucker || 0;
            this.targetMorphs.mouthClose = cl * 0.5;
            this.targetMorphs.mouthPressLeft = cl * 0.6;
            this.targetMorphs.mouthPressRight = cl * 0.6;
            this.targetMorphs.mouthStretchLeft = st * 0.7;
            this.targetMorphs.mouthStretchRight = st * 0.7;
            this.targetMorphs.mouthLowerDownLeft = jw * 0.35;
            this.targetMorphs.mouthLowerDownRight = jw * 0.35;
          }
        } else {
          const restDecay = Math.max(0, 1 - (elapsedWord - speechTrack.durationMs * 1.05) / 140);
          this.targetMorphs.viseme_sil = 0.4;
          this.targetMorphs.jawOpen = 0.03 * restDecay;
        }
      }

      const stressPulse = Math.max(0, 1 - (now - speechTrack.lastStressAt) / 480);
      const baseSmile = warmGreeting ? 0.38 : isQuestion ? 0.22 : 0.25;
      tSmile = Math.max(0, Math.min(0.68, baseSmile + (this.sampledViseme.smileMod || 0) * 0.5));
      tBrowUp = (isQuestion ? 0.34 : 0.12) + stressPulse * 0.26 + Math.max(0, Math.sin(tSec * 2.0)) * 0.08;

      tHeadPitch = Math.sin(tSec * 1.75) * 0.025 + stressPulse * 0.038;
      tHeadYaw = this.pointerNDC.x * 0.04 + Math.sin(tSec * 0.9) * 0.04;
      tHeadRoll = Math.sin(tSec * 1.35) * 0.022 + (isQuestion ? 0.022 : 0);
      tNeckPitch = tHeadPitch * 0.35;
      tSpineLean = 0.024;
    } else if (state === 'LISTENING') {
      const nodPulse = Math.max(0, Math.sin(tSec * 2.4));
      tSmile = userSpeaking ? 0.48 : 0.34;
      tBrowUp = userSpeaking ? 0.22 : 0.1;
      tHeadPitch = userSpeaking ? Math.pow(nodPulse, 3) * 0.068 : Math.sin(tSec * 1.1) * 0.015;
      tHeadYaw = this.pointerNDC.x * 0.055 + Math.sin(tSec * 0.6) * 0.02;
      tHeadRoll = 0.02 + Math.sin(tSec * 0.75) * 0.014;
      tNeckPitch = userSpeaking ? 0.022 : 0.01;
      tSpineLean = userSpeaking ? 0.032 : 0.015;
    } else if (state === 'THINKING') {
      tSmile = 0.1;
      tBrowUp = 0.08;
      tBrowDown = 0.22;
      tGazeX = -0.3 + Math.sin(tSec * 0.9) * 0.1;
      tGazeY = 0.25 + Math.sin(tSec * 0.7) * 0.06;
      tHeadPitch = -0.04;
      tHeadYaw = -0.065 + Math.sin(tSec * 0.7) * 0.02;
      tHeadRoll = 0.032;
      tNeckYaw = -0.025;
    } else {
      tSmile = 0.28 + Math.sin(tSec * 0.5) * 0.04;
      tBrowUp = 0.07 + Math.sin(tSec * 0.65) * 0.03;
      tHeadPitch = Math.sin(tSec * 1.1) * 0.014;
      tHeadYaw = this.pointerNDC.x * 0.05 + Math.sin(tSec * 0.45) * 0.02;
      tHeadRoll = Math.sin(tSec * 0.55) * 0.012;
    }

    if (this.hasOculusVisemes) {
      for (let i = 0; i < OCULUS_VISEMES.length; i++) {
        const vk = OCULUS_VISEMES[i];
        const tgt = this.targetMorphs[vk];
        this.currentMorphs[vk] = expSmooth(this.currentMorphs[vk], tgt, dtMs, tgt >= this.currentMorphs[vk] ? 32 : 52);
        this._setMorphValue(vk, this.currentMorphs[vk]);
      }
    }

    const mouthArkitKeys = [
      'jawOpen',
      'mouthFunnel',
      'mouthPucker',
      'mouthClose',
      'mouthStretchLeft',
      'mouthStretchRight',
      'mouthPressLeft',
      'mouthPressRight',
      'mouthLowerDownLeft',
      'mouthLowerDownRight',
    ];
    for (let i = 0; i < mouthArkitKeys.length; i++) {
      const k = mouthArkitKeys[i];
      const tgt = this.targetMorphs[k] || 0;
      const tau = tgt >= this.currentMorphs[k] ? 32 : 54;
      this.currentMorphs[k] = expSmooth(this.currentMorphs[k], tgt, dtMs, tau);
      this._setMorphValue(k, this.currentMorphs[k]);
    }

    this.rigKinematics.smile = expSmooth(this.rigKinematics.smile, tSmile, dtMs, 170);
    this.rigKinematics.browUp = expSmooth(this.rigKinematics.browUp, tBrowUp, dtMs, 145);
    this.rigKinematics.browDown = expSmooth(this.rigKinematics.browDown, tBrowDown, dtMs, 160);
    this.rigKinematics.blink = targetBlink;
    this.rigKinematics.gazeX = expSmooth(this.rigKinematics.gazeX, tGazeX, dtMs, 130);
    this.rigKinematics.gazeY = expSmooth(this.rigKinematics.gazeY, tGazeY, dtMs, 130);

    const sm = this.rigKinematics.smile;
    this._setMorphValue('mouthSmile', sm);
    this._setMorphValue('mouthSmileLeft', sm);
    this._setMorphValue('mouthSmileRight', sm);
    this._setMorphValue('cheekSquintLeft', sm * 0.42);
    this._setMorphValue('cheekSquintRight', sm * 0.42);

    this._setMorphValue('browInnerUp', this.rigKinematics.browUp);
    this._setMorphValue('browOuterUpLeft', this.rigKinematics.browUp * 0.72);
    this._setMorphValue('browOuterUpRight', this.rigKinematics.browUp * 0.72);
    this._setMorphValue('browDownLeft', this.rigKinematics.browDown);
    this._setMorphValue('browDownRight', this.rigKinematics.browDown);

    this._setMorphValue('eyeBlinkLeft', this.rigKinematics.blink);
    this._setMorphValue('eyeBlinkRight', this.rigKinematics.blink);

    const gx = this.rigKinematics.gazeX;
    const gy = this.rigKinematics.gazeY;
    this._setMorphValue('eyeLookInLeft', gx < 0 ? -gx : 0);
    this._setMorphValue('eyeLookOutRight', gx < 0 ? -gx : 0);
    this._setMorphValue('eyeLookOutLeft', gx > 0 ? gx : 0);
    this._setMorphValue('eyeLookInRight', gx > 0 ? gx : 0);
    this._setMorphValue('eyeLookUpLeft', gy > 0 ? gy : 0);
    this._setMorphValue('eyeLookUpRight', gy > 0 ? gy : 0);
    this._setMorphValue('eyeLookDownLeft', gy < 0 ? -gy : 0);
    this._setMorphValue('eyeLookDownRight', gy < 0 ? -gy : 0);

    this.rigKinematics.headPitch = expSmooth(this.rigKinematics.headPitch, tHeadPitch, dtMs, 220);
    this.rigKinematics.headYaw = expSmooth(this.rigKinematics.headYaw, tHeadYaw, dtMs, 240);
    this.rigKinematics.headRoll = expSmooth(this.rigKinematics.headRoll, tHeadRoll, dtMs, 250);
    this.rigKinematics.neckPitch = expSmooth(this.rigKinematics.neckPitch, tNeckPitch, dtMs, 240);
    this.rigKinematics.neckYaw = expSmooth(this.rigKinematics.neckYaw, tNeckYaw, dtMs, 260);
    this.rigKinematics.spineBreath = expSmooth(this.rigKinematics.spineBreath, tSpineBreath, dtMs, 180);
    this.rigKinematics.spineLean = expSmooth(this.rigKinematics.spineLean, tSpineLean, dtMs, 340);

    if (this.activeRigType === 'metahuman' && this.restQuats.__root) {
      // Pivot entire MetaHuman cleanly so unskinned Hair & Eyebrows move in lockstep
      this._tmpEuler.set(
        this.rigKinematics.headPitch * 0.45 + this.rigKinematics.spineBreath * 0.5,
        this.rigKinematics.headYaw * 0.55,
        this.rigKinematics.headRoll * 0.45,
        'XYZ'
      );
      this._tmpQuat.setFromEuler(this._tmpEuler);
      this.currentModel.quaternion.copy(this.restQuats.__root).multiply(this._tmpQuat);
    } else {
      this._applyBoneOffset('Spine2', this.rigKinematics.spineLean + this.rigKinematics.spineBreath, 0, 0);
      this._applyBoneOffset('Neck', this.rigKinematics.neckPitch, this.rigKinematics.neckYaw, 0);
      this._applyBoneOffset(
        'Head',
        this.rigKinematics.headPitch,
        this.rigKinematics.headYaw,
        this.rigKinematics.headRoll
      );
      this._applyBoneOffset('LeftShoulder', 0, 0, this.rigKinematics.spineBreath * 0.45);
      this._applyBoneOffset('RightShoulder', 0, 0, -this.rigKinematics.spineBreath * 0.45);
    }

    if (eqBarRefs?.current) {
      const mouthEnergy =
        state === 'SPEAKING' && !isPaused
          ? Math.min(
            1,
            (this.currentMorphs.jawOpen || 0) * 1.45 +
            (this.currentMorphs.viseme_aa || 0) * 0.35 +
            (this.currentMorphs.viseme_O || 0) * 0.25
          )
          : 0;
      const barWeights = [0.42, 0.78, 1.0, 0.88, 0.64, 0.92, 0.48];
      for (let i = 0; i < eqBarRefs.current.length; i++) {
        const el = eqBarRefs.current[i];
        if (!el) continue;
        const h =
          state === 'SPEAKING'
            ? 4 + Math.round(mouthEnergy * barWeights[i] * 18 + Math.abs(Math.sin(tSec * 9 + i)) * mouthEnergy * 4)
            : 4;
        el.style.height = `${h}px`;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    this._clearCurrentModel();
    this.controls?.dispose?.();
    this.backdropTex?.dispose?.();
    this.backdropGeo?.dispose?.();
    this.backdropMat?.dispose?.();
    this.roomEnvTex?.dispose?.();
    this.draco?.dispose?.();
    this.renderer?.dispose?.();
  }
}
