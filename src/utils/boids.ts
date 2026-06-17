/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Boid, Config, Vector2D } from '../types';

export const createVector = (x: number, y: number): Vector2D => ({ x, y });

export const add = (v1: Vector2D, v2: Vector2D): Vector2D => ({
  x: v1.x + v2.x,
  y: v1.y + v2.y,
});

export const sub = (v1: Vector2D, v2: Vector2D): Vector2D => ({
  x: v1.x - v2.x,
  y: v1.y - v2.y,
});

export const mul = (v: Vector2D, s: number): Vector2D => ({
  x: v.x * s,
  y: v.y * s,
});

export const div = (v: Vector2D, s: number): Vector2D => ({
  x: v.x / s,
  y: v.y / s,
});

export const mag = (v: Vector2D): number => Math.sqrt(v.x * v.x + v.y * v.y);

export const normalize = (v: Vector2D): Vector2D => {
  const m = mag(v);
  return m > 0 ? div(v, m) : createVector(0, 0);
};

export const limit = (v: Vector2D, max: number): Vector2D => {
  const m = mag(v);
  if (m > max) {
    return mul(normalize(v), max);
  }
  return v;
};

export const setMag = (v: Vector2D, m: number): Vector2D => {
  return mul(normalize(v), m);
};

export const dist = (v1: Vector2D, v2: Vector2D): number => {
  return mag(sub(v1, v2));
};

export const initBoids = (count: number, width: number, height: number): Boid[] => {
  return Array.from({ length: count }).map((_, i) => ({
    id: String(i),
    position: createVector(Math.random() * width, Math.random() * height),
    velocity: createVector((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4),
    acceleration: createVector(0, 0),
  }));
};

export const updateBoids = (boids: Boid[], config: Config, width: number, height: number, predator?: Vector2D): Boid[] => {
  return boids.map((boid) => {
    const alignFlock = boids.filter((other) => other !== boid && dist(boid.position, other.position) < config.perceptionRadius);
    const separateFlock = boids.filter((other) => other !== boid && dist(boid.position, other.position) < config.separationRadius);

    let alignment = createVector(0, 0);
    let cohesion = createVector(0, 0);
    let separation = createVector(0, 0);
    let avoidance = createVector(0, 0);
    let wander = createVector(0, 0);
    let formation = createVector(0, 0);

    // Predator Avoidance
    if (predator) {
        const d = dist(boid.position, predator);
        if (d < 150) {
            let diff = sub(boid.position, predator);
            diff = div(diff, Math.max(d, 0.1));
            avoidance = setMag(diff, config.maxSpeed * 1.5);
            avoidance = sub(avoidance, boid.velocity);
            avoidance = limit(avoidance, config.maxForce * 2);
        }
    }

    // Alignment and Cohesion use perceptionRadius
    if (alignFlock.length > 0) {
      // Alignment
      alignment = alignFlock.reduce((acc, other) => add(acc, other.velocity), createVector(0, 0));
      alignment = div(alignment, alignFlock.length);
      alignment = setMag(alignment, config.maxSpeed);
      alignment = sub(alignment, boid.velocity);
      alignment = limit(alignment, config.maxForce);

      // Cohesion
      cohesion = alignFlock.reduce((acc, other) => add(acc, other.position), createVector(0, 0));
      cohesion = div(cohesion, alignFlock.length);
      cohesion = sub(cohesion, boid.position);
      cohesion = setMag(cohesion, config.maxSpeed);
      cohesion = sub(cohesion, boid.velocity);
      cohesion = limit(cohesion, config.maxForce);
    }

    // Separation uses separationRadius
    if (separateFlock.length > 0) {
      separation = separateFlock.reduce((acc, other) => {
        const d = dist(boid.position, other.position);
        let diff = sub(boid.position, other.position);
        diff = div(diff, Math.max(d, 0.1)); // avoid division by zero
        return add(acc, diff);
      }, createVector(0, 0));
      separation = div(separation, separateFlock.length);
      separation = setMag(separation, config.maxSpeed);
      separation = sub(separation, boid.velocity);
      separation = limit(separation, config.maxForce);
    }

    let isLeader = true;
    if (alignFlock.length > 0) {
        // A leader is a boid that doesn't have anyone in its front 120 degree arc
        const forward = normalize(boid.velocity);
        const hasAnyoneInFront = alignFlock.some(other => {
            const toOther = normalize(sub(other.position, boid.position));
            const dot = forward.x * toOther.x + forward.y * toOther.y;
            return dot > 0.5; // cos(60 degrees) = 0.5, so 120 degree arc
        });
        isLeader = !hasAnyoneInFront;
    }

    // Migratory Mode Formation Logic
    if (config.migratoryMode && alignFlock.length > 0) {
      const boidId = typeof boid.id === 'number' ? boid.id : parseInt(String(boid.id).split('-')[1]) || 0;
      const preferredSide = boidId % 2 === 0 ? 1 : -1; // Even -> Right, Odd -> Left
      
      const forward = normalize(boid.velocity);
      let influencer = null;
      let minScore = Infinity;

      for (const other of alignFlock) {
        const toOther = sub(other.position, boid.position);
        const d = dist(boid.position, other.position);
        const dot = forward.x * (toOther.x / d) + forward.y * (toOther.y / d);
        
        // Find best boid in front to follow
        if (dot > 0.2 && d > 20) { 
          // Score based on distance and how well they align with our "side"
          const side = createVector(-forward.y, forward.x);
          const lateralDot = side.x * (toOther.x / d) + side.y * (toOther.y / d);
          
          // We prefer influencers who are on the OPPOSITE side of our preferred wing 
          // (because we want to be to the side of them)
          const sideScore = Math.abs(lateralDot - (preferredSide * -0.5)); 
          const score = d + sideScore * 100;

          if (score < minScore) {
            minScore = score;
            influencer = other;
          }
        }
      }

      if (influencer) {
        const influencerForward = normalize(influencer.velocity);
        const side = createVector(-influencerForward.y, influencerForward.x);
        
        // V-formation sweet spots (back and to the side)
        const spacing = 45;
        const lateralOffset = 35;
        
        const target = add(
          sub(influencer.position, mul(influencerForward, spacing)), 
          mul(side, lateralOffset * preferredSide)
        );
        
        let steer = sub(target, boid.position);
        const d = mag(steer);
        
        if (d > 0) {
          // Slow down as we approach the "slot"
          const speed = d < 40 ? (d / 40) * config.maxSpeed : config.maxSpeed;
          steer = setMag(steer, speed);
          steer = sub(steer, boid.velocity);
          formation = limit(steer, config.maxForce * 1.5);
        }
      }
    }

    if (isLeader && config.wanderWeight > 0) {
        // Simple random unit vector force
        const angle = Math.random() * Math.PI * 2;
        wander = createVector(Math.cos(angle), Math.sin(angle));
    }

    const accel = add(
      add(
        add(
          add(
            add(mul(alignment, config.alignmentWeight), mul(cohesion, config.cohesionWeight)),
            mul(separation, config.separationWeight)
          ),
          mul(avoidance, 5) // Strong avoidance force
        ),
        mul(wander, config.wanderWeight)
      ),
      mul(formation, config.formationWeight)
    );

    let newVelocity = add(boid.velocity, accel);
    newVelocity = limit(newVelocity, config.maxSpeed);

    let newPosition = add(boid.position, newVelocity);

    // Screen wrap
    if (newPosition.x > width) newPosition.x = 0;
    if (newPosition.x < 0) newPosition.x = width;
    if (newPosition.y > height) newPosition.y = 0;
    if (newPosition.y < 0) newPosition.y = height;

    return {
      ...boid,
      position: newPosition,
      velocity: newVelocity,
      acceleration: accel,
      isLeader,
    };
  });
};
