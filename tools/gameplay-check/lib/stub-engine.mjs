// Stand-in for src/core/engine.js in Node: a scene and a camera, no renderer. step() in world.mjs runs the updaters.
import * as THREE from 'three';

export const root = document.createElement('div');
export const scene = new THREE.Scene();
export const renderer = { domElement: root, shadowMap: {}, capabilities: {}, info: {}, compile() {}, setPixelRatio() {} };
export const camera = new THREE.PerspectiveCamera(44, 9 / 16, 0.5, 140);
export const CAMERA_OFFSET = new THREE.Vector3(0, 29, 17.3);
export const sun = new THREE.DirectionalLight(0xffffff, 1);
export const camTarget = new THREE.Vector3();
export const viewReach = { x: 12, back: 22, front: 11 };
export const viewSize = { w: 430, h: 932 };
export const updaters = [];
export let paused = false;
export function setPaused(p) { paused = p; }
export function onUpdate(fn) { updaters.push(fn); return () => { const i = updaters.indexOf(fn); if (i >= 0) updaters.splice(i, 1); }; }
export function follow() {}
export function setCameraBounds() {}
export function setCameraLead() {}
export function setCameraFocus() {}
export function setCameraZoom() {}
export function setCameraTilt() {}
let shot = null;
export function setCameraShot(fn) { shot = fn; if (fn) fn(camera, camTarget, 0); }
export const inShot = () => !!shot;
export function gamePose(at, look) { at.copy(CAMERA_OFFSET).add(camTarget); look.copy(camTarget); }
export function applyPerf() {}
export function start() {}
export function leadForScreenY() { return 0; }
export function worldToScreen() { return { x: 0, y: 0, visible: true }; }
