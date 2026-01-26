import { useEffect, useRef, useState } from "react";

interface OrbProps {
  state?: "idle" | "recording" | "processing" | "playing";
  className?: string;
}

export function Orb({ state = "idle", className = "" }: OrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dimensions, setDimensions] = useState({ width: 200, height: 200 });
  const animationRef = useRef<number>(0);
  const timeRef = useRef<number>(0);

  useEffect(() => {
    const updateDimensions = () => {
      const isMobile = window.innerWidth < 768;
      setDimensions({
        width: isMobile ? 120 : 200,
        height: isMobile ? 120 : 200,
      });
    };

    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const colorMap = {
      idle: { r: 167, g: 210, b: 243 },    // Baby Blue #A7D2F3
      recording: { r: 243, g: 112, b: 112 }, // Glaze Red #F37070
      processing: { r: 219, g: 167, b: 243 }, // Lavender #DBA7F3
      playing: { r: 167, g: 243, b: 208 },   // Mint #A7F3D0
    };

    const targetColor = colorMap[state];
    const currentColor = { ...targetColor };
    let colorTransition = 0;

    const animate = () => {
      timeRef.current += 0.008;
      colorTransition = Math.min(colorTransition + 0.02, 1);

      // Smooth color transition
      currentColor.r = targetColor.r * colorTransition + (167 * (1 - colorTransition));
      currentColor.g = targetColor.g * colorTransition + (210 * (1 - colorTransition));
      currentColor.b = targetColor.b * colorTransition + (243 * (1 - colorTransition));

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Create gradient background (soft glow)
      const gradient = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        0,
        canvas.width / 2,
        canvas.height / 2,
        canvas.width / 2
      );
      gradient.addColorStop(
        0,
        `rgba(${currentColor.r}, ${currentColor.g}, ${currentColor.b}, 0.3)`
      );
      gradient.addColorStop(
        0.5,
        `rgba(${currentColor.r}, ${currentColor.g}, ${currentColor.b}, 0.15)`
      );
      gradient.addColorStop(
        1,
        `rgba(${currentColor.r}, ${currentColor.g}, ${currentColor.b}, 0)`
      );
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw main blob with soft clay effect
      ctx.beginPath();

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const baseRadius = Math.min(canvas.width, canvas.height) * 0.35;

      // Create organic blob shape
      const points: { x: number; y: number }[] = [];
      const numPoints = 8;

      for (let i = 0; i < numPoints; i++) {
        const angle = (i / numPoints) * Math.PI * 2;
        const wobble =
          Math.sin(timeRef.current * (2 + i * 0.3)) * 8 +
          Math.cos(timeRef.current * (1.5 + i * 0.2)) * 5;

        const radius = baseRadius + wobble;
        points.push({
          x: centerX + Math.cos(angle) * radius,
          y: centerY + Math.sin(angle) * radius,
        });
      }

      // Draw smooth curve through points
      ctx.moveTo((points[0].x + points[numPoints - 1].x) / 2, (points[0].y + points[numPoints - 1].y) / 2);

      for (let i = 0; i < numPoints; i++) {
        const point = points[i];
        const nextPoint = points[(i + 1) % numPoints];
        const midX = (point.x + nextPoint.x) / 2;
        const midY = (point.y + nextPoint.y) / 2;
        ctx.quadraticCurveTo(point.x, point.y, midX, midY);
      }

      ctx.closePath();

      // Soft claymorphism fill
      const blobGradient = ctx.createRadialGradient(
        centerX - 20,
        centerY - 20,
        0,
        centerX,
        centerY,
        baseRadius * 1.5
      );
      blobGradient.addColorStop(0, `rgba(255, 255, 255, 0.4)`);
      blobGradient.addColorStop(0.5, `rgba(${currentColor.r}, ${currentColor.g}, ${currentColor.b}, 0.6)`);
      blobGradient.addColorStop(1, `rgba(${currentColor.r}, ${currentColor.g}, ${currentColor.b}, 0.8)`);

      ctx.fillStyle = blobGradient;
      ctx.fill();

      // Subtle border
      ctx.strokeStyle = `rgba(${currentColor.r}, ${currentColor.g}, ${currentColor.b}, 0.5)`;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner highlight for 3D effect
      ctx.beginPath();
      ctx.ellipse(centerX - 25, centerY - 25, 30, 20, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
      ctx.fill();

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [state, dimensions]);

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Shadow */}
      <div
        className="absolute rounded-full blur-xl opacity-30"
        style={{
          width: dimensions.width * 0.8,
          height: dimensions.height * 0.3,
          background: `linear-gradient(to right,
            rgba(167, 210, 243, 0.5),
            rgba(219, 167, 243, 0.5),
            rgba(167, 243, 208, 0.5))`,
          transform: `translateY(${dimensions.height * 0.5}px)`,
        }}
      />

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="relative z-10"
        style={{
          filter: "blur(0.5px)",
        }}
      />
    </div>
  );
}
