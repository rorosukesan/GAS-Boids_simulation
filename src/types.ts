/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Vector2D {
  x: number;
  y: number;
}

export interface Boid {
  id: string;
  position: Vector2D;
  velocity: Vector2D;
  acceleration: Vector2D;
  isLeader?: boolean;
}

export interface Config {
  boidCount: number;
  maxSpeed: number;
  maxForce: number;
  perceptionRadius: number;
  separationRadius: number;
  separationWeight: number;
  alignmentWeight: number;
  cohesionWeight: number;
  wanderWeight: number;
  migratoryMode: boolean;
  formationWeight: number;
  showPerception: boolean;
  color: string;
}
