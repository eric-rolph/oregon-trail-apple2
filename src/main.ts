/**
 * The Oregon Trail (v1.4) — Main Entry Point
 * Embeds Apple2TS emulator to play the game, with our retro CRT UI wrapper.
 */

// ── Prairie Dusk Background ─────────────────────────────────
function initPrairie() {
  const c = document.getElementById('starfield') as HTMLCanvasElement;
  if (!c) return;
  const ctx = c.getContext('2d')!;
  const draw = () => {
    const w = c.width;
    const h = c.height;
    const horizon = h * 0.68;

    // Dusk sky gradient matching warm pioneer dark palette
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#120d0a');
    sky.addColorStop(0.65, '#261a12');
    sky.addColorStop(1, '#3d2817');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);

    // Subtle twilight stars
    ctx.fillStyle = 'rgba(255, 232, 195, 0.35)';
    for (let i = 0; i < 60; i++) {
      const sx = ((i * 197) % 1000) / 1000 * w;
      const sy = ((i * 353) % 1000) / 1000 * (horizon * 0.72);
      const r = (i % 3 === 0) ? 1.4 : 0.8;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant prairie ridge silhouettes
    ctx.fillStyle = '#241810';
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    ctx.lineTo(w * 0.18, horizon - h * 0.14);
    ctx.lineTo(w * 0.38, horizon - h * 0.04);
    ctx.lineTo(w * 0.62, horizon - h * 0.12);
    ctx.lineTo(w * 0.82, horizon - h * 0.18);
    ctx.lineTo(w, horizon - h * 0.06);
    ctx.lineTo(w, horizon);
    ctx.closePath();
    ctx.fill();

    // Dark prairie ground
    const ground = ctx.createLinearGradient(0, horizon, 0, h);
    ground.addColorStop(0, '#1c2416');
    ground.addColorStop(1, '#120f0b');
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizon, w, h - horizon);
  };

  const resize = () => {
    c.width = innerWidth;
    c.height = innerHeight;
    draw();
  };
  resize();
  addEventListener('resize', resize);
}

// ── Status Updater ──────────────────────────────────────────
function setStatus(msg: string) {
  const el = document.getElementById('load-status');
  if (el) el.textContent = msg;
}

// ── Build the emulator URL ──────────────────────────────────
function getEmulatorURL(color = 'color', speed = 'normal'): string {
  const origin = window.location.origin;
  const diskURL = `${origin}/disks/oregon_trail.dsk`;
  
  const params = new URLSearchParams({
    machine: 'apple2ee',
    appmode: 'embed',
    color: color,
    speed: speed,
  });
  return `/emulator/index.html?${params.toString()}#${encodeURI(diskURL)}`;
}

// ── Boot ─────────────────────────────────────────────────────
async function boot() {
  initPrairie();
  const overlay = document.getElementById('loading-overlay')!;
  const led = document.getElementById('drive-led')!;
  const emulatorFrame = document.getElementById('emulator-frame') as HTMLIFrameElement;
  const screen = document.getElementById('screen') as HTMLCanvasElement;

  try {
    // Verify disk image is accessible
    setStatus('Verifying disk image…');
    const checkA = await fetch('/disks/oregon_trail.dsk', { method: 'HEAD' });
    
    if (!checkA.ok) {
      throw new Error('Disk image not found on server');
    }
    
    setStatus('Disk images verified ✓');
    
    // Flash drive LED
    led.classList.add('active');
    
    setStatus('Loading Apple IIe emulator…');
    
    // Build the emulator URL and load it
    const emulatorURL = getEmulatorURL();
    console.log('[OregonTrail] Emulator URL:', emulatorURL);
    
    // Show the iframe, hide the canvas placeholder
    screen.style.display = 'none';
    emulatorFrame.style.display = 'block';
    emulatorFrame.src = emulatorURL;
    
    // Wait for iframe to load
    emulatorFrame.addEventListener('load', () => {
      setStatus('Apple IIe booting from disk…');
      setTimeout(() => {
        overlay.classList.add('hidden');
        led.classList.remove('active');
      }, 1500);
    });
    
    // Timeout fallback — hide overlay after 8 seconds regardless
    setTimeout(() => {
      overlay.classList.add('hidden');
    }, 8000);

    // ── Control buttons ────────────────────────────────────
    document.getElementById('btn-reset')?.addEventListener('click', () => {
      emulatorFrame.src = getEmulatorURL();
      led.classList.add('active');
      setTimeout(() => led.classList.remove('active'), 2000);
    });

    // Removed Side B logic

    document.getElementById('btn-save')?.addEventListener('click', () => {
      if (emulatorFrame.contentWindow) {
        emulatorFrame.contentWindow.postMessage({ type: 'saveState' }, window.location.origin);
        setStatus('Saving Game State...');
        led.classList.add('active');
        setTimeout(() => led.classList.remove('active'), 500);
      }
    });

    const fileInput = document.getElementById('load-file-input') as HTMLInputElement;
    document.getElementById('btn-load')?.addEventListener('click', () => {
      fileInput?.click();
    });

    fileInput?.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file && emulatorFrame.contentWindow) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const buffer = event.target?.result as ArrayBuffer;
          const dataArray = Array.from(new Uint8Array(buffer));
          emulatorFrame.contentWindow!.postMessage({
            type: 'loadState',
            filename: file.name,
            data: dataArray
          }, window.location.origin);
          setStatus('Game State Loaded');
          led.classList.add('active');
          setTimeout(() => led.classList.remove('active'), 500);
        };
        reader.readAsArrayBuffer(file);
      }
    });

    document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
      const monitor = document.querySelector('.monitor-inner') as HTMLElement;
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        monitor.requestFullscreen();
      }
    });

    // Color mode selector — rebuild URL with new color param
    document.getElementById('color-select')?.addEventListener('change', (e) => {
      const mode = (e.target as HTMLSelectElement).value;
      const colorMap: Record<string, string> = {
        'color': 'color',
        'green': 'green',
        'amber': 'amber',
        'white': 'white',
      };
      
      const speedSelect = document.getElementById('speed-select') as HTMLSelectElement | null;
      const speedMap: Record<string, string> = {
        '1': 'normal',
        '2': 'two',
        '4': 'fast',
        '0': 'warp',
      };
      const speedVal = speedSelect ? speedMap[speedSelect.value] : 'normal';
      
      emulatorFrame.src = getEmulatorURL(colorMap[mode] || 'color', speedVal || 'normal');
    });

    // Speed selector
    document.getElementById('speed-select')?.addEventListener('change', (e) => {
      const speedVal = (e.target as HTMLSelectElement).value;
      const speedMap: Record<string, string> = {
        '1': 'normal',
        '2': 'two',
        '4': 'fast',
        '0': 'warp',
      };
      
      const colorSelect = document.getElementById('color-select') as HTMLSelectElement | null;
      const colorMap: Record<string, string> = {
        'color': 'color',
        'green': 'green',
        'amber': 'amber',
        'white': 'white',
      };
      const colorVal = colorSelect ? colorMap[colorSelect.value] : 'color';

      emulatorFrame.src = getEmulatorURL(colorVal || 'color', speedMap[speedVal] || 'normal');
    });

    // Focus the iframe when clicking the monitor area
    document.querySelector('.monitor-inner')?.addEventListener('click', () => {
      emulatorFrame.focus();
    });

    console.log('[OregonTrail] Apple IIe emulator loaded via Apple2TS');
    console.log('[OregonTrail] Disk:', checkA.headers.get('content-length'), 'bytes');

  } catch (err) {
    setStatus(`ERROR: ${err}`);
    console.error('[OregonTrail] Boot failed:', err);
  }
}

document.addEventListener('DOMContentLoaded', boot);
