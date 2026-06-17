/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from 'react';
import { Boid, Config, Vector2D } from '../types';
import { initBoids, updateBoids } from '../utils/boids';

interface BoidsCanvasProps {
  config: Config;
  onFPSUpdate?: (fps: number) => void;
}

export default function BoidsCanvas({ config, onFPSUpdate }: BoidsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boidsRef = useRef<Boid[]>([]);
  const requestRef = useRef<number>(0);
  const mousePosRef = useRef<Vector2D | null>(null);
  const isPredatorActiveRef = useRef<boolean>(false);
  const lastTimeRef = useRef<number>(performance.now());
  const framesRef = useRef<number>(0);
  const lastFpsUpdateRef = useRef<number>(performance.now());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mousePosRef.current = { 
        x: e.clientX - rect.left, 
        y: e.clientY - rect.top 
      };
    };

    const handleMouseDown = (e: MouseEvent) => {
      // Don't toggle if clicking on UI elements
      if ((e.target as HTMLElement).closest('.glass-panel') || (e.target as HTMLElement).closest('button')) return;
      isPredatorActiveRef.current = !isPredatorActiveRef.current;
    };

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      boidsRef.current = initBoids(config.boidCount, canvas.width, canvas.height);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('resize', resize);
    resize();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('resize', resize);
    };
  }, [config.boidCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const animate = (time: number) => {
      // FPS Calculation
      framesRef.current++;
      const now = time;
      const elapsed = now - lastFpsUpdateRef.current;

      if (elapsed > 500) { // Update every 500ms
        const fps = (framesRef.current * 1000) / elapsed;
        onFPSUpdate?.(fps);
        framesRef.current = 0;
        lastFpsUpdateRef.current = now;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Background
      ctx.fillStyle = '#0a0a0b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const predator = isPredatorActiveRef.current ? mousePosRef.current || undefined : undefined;
      boidsRef.current = updateBoids(boidsRef.current, config, canvas.width, canvas.height, predator);

      // Draw Predator
      if (isPredatorActiveRef.current && mousePosRef.current) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(mousePosRef.current.x, mousePosRef.current.y, 40, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
          ctx.lineWidth = 2;
          ctx.stroke();
          
          ctx.beginPath();
          ctx.arc(mousePosRef.current.x, mousePosRef.current.y, 5, 0, Math.PI * 2);
          ctx.fillStyle = '#ef4444';
          ctx.shadowBlur = 20;
          ctx.shadowColor = '#ef4444';
          ctx.fill();
          ctx.restore();
      }

      boidsRef.current.forEach((boid) => {
        const { x, y } = boid.position;
        const angle = Math.atan2(boid.velocity.y, boid.velocity.x);

        // Draw Boid
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-4, 4);
        ctx.lineTo(-4, -4);
        ctx.closePath();
        
        ctx.fillStyle = boid.isLeader ? '#fff' : config.color;
        ctx.shadowBlur = boid.isLeader ? 15 : 10;
        ctx.shadowColor = boid.isLeader ? '#fff' : config.color;
        ctx.fill();

        if (boid.isLeader) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        if (config.showPerception) {
            ctx.beginPath();
            ctx.arc(0, 0, config.perceptionRadius, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.stroke();
        }

        ctx.restore();
      });

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [config]);

  return (
    <div className="relative w-full h-full bg-[radial-gradient(circle_at_center,#111115_0%,#08080A_100%)] overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block"
      />
    </div>
  );
}
