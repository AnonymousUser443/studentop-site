const steps = 32;
const unit = (value: number) => Math.max(0, Math.min(1, value));

/** A deterministic diagonal burn front. Both the paper edge and the sparks follow it. */
function front(progress: number, y: number) {
  return -.25 + progress * 1.5 + (y - .5) * .33
    + Math.sin(y * 27 - progress * 8) * .027 + Math.sin(y * 84 + progress * 6) * .009;
}

export function createPaperBurn(paper: HTMLElement, canvas: HTMLCanvasElement, reduceFlash: boolean) {
  const context = canvas.getContext('2d');
  const points = Array.from({ length: steps + 1 }, (_, i) => i / steps);
  let seed = 40837;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const sparks = Array.from({ length: reduceFlash ? 32 : 86 }, () => ({
    born: random() * .93, y: random(), life: .12 + random() * .27,
    drift: .018 + random() * .10, rise: .035 + random() * .28, size: .5 + random() * 1.65, gold: random() > .53,
  }));
  let width = 0, height = 0, lastProgress = 0;
  function paint(progress: number) {
    lastProgress = progress;
    const edge = points.map(y => front(progress, y));
    paper.style.clipPath = progress >= 1 ? 'inset(0 0 0 100%)'
      : `polygon(100% 0,100% 100%,${points.map((y, i) => `${(edge[i] * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`).reverse().join(',')})`;
    if (!context || !width || !height) return;
    context.clearRect(0, 0, width, height);
    if (progress <= 0 || progress > 1.22) return;

    if (progress < 1) {
      context.beginPath();
      points.forEach((y, i) => context.lineTo(edge[i] * width, y * height));
      context.lineJoin = 'round';
      context.globalAlpha = 1;
      for (const [size, color] of [[13, 'rgba(49,24,13,.38)'], [6, 'rgba(122,47,19,.78)'], [2.3, '#ef8a42'], [1, '#ffcb82']] as const) {
        context.lineWidth = reduceFlash ? size * .68 : size;
        context.strokeStyle = color;
        context.stroke();
      }
    }
    for (const spark of sparks) {
      const age = (progress - spark.born) / spark.life;
      if (age <= 0 || age >= 1) continue;
      const initialX = front(spark.born, spark.y);
      if (initialX < 0 || initialX > 1) continue;
      const x = (initialX - age * spark.drift + Math.sin(age * 9 + spark.y * 12) * .013 * age) * width;
      const y = (spark.y - age * spark.rise) * height;
      context.globalAlpha = unit(1 - age) * (reduceFlash ? .65 : .94);
      context.fillStyle = spark.gold ? '#ffd38c' : '#d95d36';
      context.beginPath();
      context.ellipse(x, y, spark.size * (1 - age * .54), spark.size * .68, -.7, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }
  const resize = () => {
    width = canvas.clientWidth; height = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    context?.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(lastProgress);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return { paint, dispose: () => observer.disconnect() };
}
