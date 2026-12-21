/**
 * 第一人称运动：走/跑/跳/游，地形吸附，视角由 input 给出的增量驱动。
 * 不依赖物理引擎——地形高度函数本身就是碰撞体。
 */
import * as THREE from '../vendor/three.module.min.js';
import { WORLD } from '../config.js';

export function createRig(camera, { terrain, spawn }) {
  const state = {
    pos: new THREE.Vector3(spawn.x, 0, spawn.z),
    vel: new THREE.Vector3(),
    yaw: spawn.yaw || 0,
    pitch: -0.05,
    onGround: true,
    swimming: false,
    bob: 0,
  };
  state.pos.y = Math.max(terrain.heightAt(state.pos.x, state.pos.z), WORLD.seaLevel) + WORLD.eyeHeight;

  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const wish = new THREE.Vector3();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');

  function look(dx, dy) {
    state.yaw -= dx;
    state.pitch = THREE.MathUtils.clamp(state.pitch - dy, -1.35, 1.35);
  }

  function teleport(x, z, yaw) {
    state.pos.set(x, terrain.heightAt(x, z) + WORLD.eyeHeight + 0.2, z);
    state.vel.set(0, 0, 0);
    if (typeof yaw === 'number') state.yaw = yaw;
  }

  function update(dt, input) {
    const speed = input.run ? WORLD.runSpeed : WORLD.walkSpeed;
    const swimFactor = state.swimming ? 0.42 : 1;
    const accel = state.onGround ? 42 : 12;

    forward.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
    right.set(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
    wish.set(0, 0, 0)
      .addScaledVector(forward, input.move.z)
      .addScaledVector(right, input.move.x);
    if (wish.lengthSq() > 1) wish.normalize();
    wish.multiplyScalar(speed * swimFactor);

    state.vel.x += (wish.x - state.vel.x) * Math.min(1, accel * dt);
    state.vel.z += (wish.z - state.vel.z) * Math.min(1, accel * dt);

    // 竖直：重力 + 跳跃 + 水面浮力
    const ground = terrain.heightAt(state.pos.x, state.pos.z);
    const feet = state.pos.y - WORLD.eyeHeight;
    state.swimming = ground < WORLD.seaLevel - 0.6;

    if (state.swimming) {
      const targetY = WORLD.seaLevel + 0.55 + WORLD.eyeHeight;
      state.vel.y += ((targetY - state.pos.y) * 6 - state.vel.y) * Math.min(1, 6 * dt);
      state.onGround = false;
    } else {
      state.vel.y -= WORLD.gravity * dt;
      if (input.jump && state.onGround) {
        state.vel.y = WORLD.jumpSpeed;
        state.onGround = false;
      }
    }

    state.pos.x += state.vel.x * dt;
    state.pos.z += state.vel.z * dt;
    state.pos.y += state.vel.y * dt;

    // 世界边界：别游出海的尽头
    const limit = 900;
    state.pos.x = THREE.MathUtils.clamp(state.pos.x, -limit, limit);
    state.pos.z = THREE.MathUtils.clamp(state.pos.z, -limit, limit);

    // 落地
    const floor = Math.max(terrain.heightAt(state.pos.x, state.pos.z), WORLD.seaLevel - 3.2) + WORLD.eyeHeight;
    if (!state.swimming && state.pos.y <= floor) {
      state.pos.y = floor;
      state.vel.y = 0;
      state.onGround = true;
    }

    // 走路轻微起伏
    const planar = Math.hypot(state.vel.x, state.vel.z);
    state.bob += dt * planar * 1.6;
    const bobY = state.onGround ? Math.sin(state.bob) * Math.min(planar / WORLD.runSpeed, 1) * 0.055 : 0;

    euler.set(state.pitch, state.yaw, 0);
    camera.quaternion.setFromEuler(euler);
    camera.position.set(state.pos.x, state.pos.y + bobY, state.pos.z);
  }

  return { state, look, teleport, update };
}
