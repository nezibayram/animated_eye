const canvas = document.getElementById("eye");
    const ctx = canvas.getContext("2d");
    let W, H, cx, cy;

    function resize() {
      const dpr = window.devicePixelRatio || 1;
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = W / 2;
      cy = H / 2;
    }
    window.addEventListener("resize", resize);
    resize();

    const WORDS = new Array(
      "clarity", "vision", "cosmos", "lucid", "insight", "dream", "focus",
      "empathy", "presence", "silence", "vivid", "wonder", "discover",
      "origin", "truth", "witness", "essence", "serenity", "illuminate",
      "observe", "imagine", "radiance", "timeless", "transcend", "mystery"
    );

    const PHRASES = new Array(
      "the eye reads what the heart remembers",
      "every ending begins somewhere",
      "what you seek is seeking you",
      "thought is the brushstroke of reality",
      "even darkness carries meaning",
      "perception creates your world",
      "in stillness the hidden becomes clear",
      "vision begins where certainty ends"
    );

    const PALETTE = new Array("#5f82eb", "#875fe1", "#4bb9d7", "#a56ee6", "#6e96f5");
    const RADII = new Array(24, 38, 53, 69, 86, 104, 123, 143, 164, 185);

    const rings = RADII.map((r, rIdx) => {
      const circ = 2 * Math.PI * r;
      const fontSize = r < 65 ? 9 : (r < 120 ? 10 : 11);
      const items = new Array();
      let angle = (rIdx * 0.65) % (Math.PI * 2);
      let used = 0;

      while (used < circ - 18) {
        const word = WORDS.at(Math.floor(Math.random() * WORDS.length));
        const col = PALETTE.at(Math.floor(Math.random() * PALETTE.length));
        const wPx = word.length * (fontSize * 0.56) + 8;
        if (used + wPx > circ) break;
        items.push({ word, fontSize, col, baseAngle: angle + (wPx * 0.5) / r, r });
        angle += wPx / r;
        used += wPx;
      }
      const speed = (rIdx % 2 === 0 ? 0.14 : -0.11) * (1 - rIdx * 0.04);
      return { r, speed, items };
    });

    const bgRows = Array.from({ length: 90 }, (_, i) => {
      let line = "";
      while (line.length < 320) {
        line += PHRASES.at(Math.floor(Math.random() * PHRASES.length)) + "   ";
      }
      return { text: line, offset: (Math.random() - 0.5) * 30, idx: i };
    });

    let mx = cx, my = cy;
    let blinkTimer = 0, nextBlink = 3.0, tTotal = 0, last = performance.now();

    window.addEventListener("mousemove", e => { mx = e.clientX; my = e.clientY; });
    window.addEventListener("mousedown", () => { blinkTimer = 0.001; });

    function lidHalfH(xNorm, openness) {
      if (Math.abs(xNorm) >= 1) return 0;
      return Math.pow(Math.max(0, 1 - xNorm * xNorm), 1.35) * openness;
    }

    function clipEyePath(eyeRx, openness) {
      ctx.beginPath();
      for (let i = -50; i <= 50; i++) {
        const xn = i / 50;
        const x = cx + xn * eyeRx;
        const y = cy - lidHalfH(xn, openness);
        if (i === -50) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = 50; i >= -50; i--) {
        const xn = i / 50;
        const x = cx + xn * eyeRx;
        const y = cy + lidHalfH(xn, openness);
        ctx.lineTo(x, y);
      }
      ctx.closePath();
    }

    function animate(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      tTotal += dt;

      nextBlink -= dt;
      if (nextBlink <= 0 && blinkTimer === 0) {
        blinkTimer = 0.001;
        nextBlink = 2.8 + Math.random() * 2.5;
      }

      const maxOpen = Math.min(130, Math.min(W, H) * 0.22);
      let openness = maxOpen;
      if (blinkTimer > 0) {
        blinkTimer += dt;
        const p = blinkTimer / 0.24;
        if (p >= 1) blinkTimer = 0;
        else openness = maxOpen * Math.abs(Math.cos(p * Math.PI));
      }

      const eyeRx = Math.min(340, W * 0.36);
      const scale = eyeRx / 340;
      const dx = Math.max(-1, Math.min(1, (mx - cx) / (W * 0.45)));
      const dy = Math.max(-1, Math.min(1, (my - cy) / (H * 0.45)));
      const irisCx = cx + dx * 75 * scale;
      const irisCy = cy + dy * 28 * scale;

      ctx.fillStyle = "#040509";
      ctx.fillRect(0, 0, W, H);

      ctx.font = "10px Helvetica, Arial, sans-serif";
      ctx.fillStyle = "rgba(175, 185, 200, 0.16)";
      bgRows.forEach(row => {
        const y = row.idx * 14;
        if (y > H + 14) return;
        const shift = -60 + Math.sin(tTotal * 0.3 + y * 0.02) * 8 + row.offset;
        ctx.fillText(row.text, shift, y);
      });

      ctx.save();
      clipEyePath(eyeRx, openness);
      ctx.clip();

      ctx.fillStyle = "rgba(200, 212, 230, 0.72)";
      bgRows.forEach(row => {
        const y = row.idx * 14;
        if (Math.abs(y - cy) > openness + 10) return;
        const shift = -60 + Math.sin(tTotal * 0.3 + y * 0.02) * 8 + row.offset;
        ctx.fillText(row.text, shift, y);
      });

      rings.forEach(ring => {
        const rot = tTotal * ring.speed;
        ring.items.forEach(item => {
          const a = item.baseAngle + rot;
          const r = item.r * scale;
          const wx = irisCx + Math.cos(a) * r;
          const wy = irisCy + Math.sin(a) * r;

          ctx.save();
          ctx.translate(wx, wy);
          ctx.rotate(a + Math.PI / 2);
          ctx.font = `${Math.max(7, Math.round(item.fontSize * scale))}px Helvetica, Arial, sans-serif`;
          ctx.fillStyle = item.col;
          ctx.globalAlpha = item.r < 45 ? 0.42 : 0.92;
          ctx.textAlign = "center";
          ctx.fillText(item.word, 0, 0);
          ctx.restore();
        });
      });

      ctx.restore();
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
