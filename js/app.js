(() => {
  const pages = [...document.querySelectorAll(".page")];
  const indicator = document.getElementById("page-indicator");
  const content = window.WEBSITE_CONTENT;
  let current = 0;
  let soundEnabled = true;
  let openedGifts = new Set();
  let lanternTimer = null, holdStart = 0, holdProgress = 0, launched = false;
  let audioElements = [];
  let activeModal = null;
  let activeAudio = null;

  function goTo(index) {
    if (index < 0 || index >= pages.length) return;
    pages[current].classList.remove("active");
    current = index;
    pages[current].classList.add("active");
    indicator.textContent = `${String(current + 1).padStart(2,"0")} / 06`;
    window.scrollTo({top:0,behavior:"smooth"});
    if (current === 5) startFireworks();
  }
  document.querySelectorAll("[data-next]").forEach(b => b.addEventListener("click", () => goTo(current + 1)));
  document.querySelectorAll("[data-prev]").forEach(b => b.addEventListener("click", () => goTo(current - 1)));

  // Memory cards and optional per-photo audio. Empty audio paths show a gentle placeholder state.
  const memoryGrid = document.getElementById("memory-grid");
  content.memories.forEach((m, i) => {
    const audioPath = m.audio || `assets/audio/song-0${i + 1}.mp3`;
    const audio = audioPath ? `<audio class="memory-audio" controls preload="none" src="${audioPath}"></audio>` :
      `<div class="audio-placeholder">♪ Add a song clip in js/content.js</div>`;
    const card = document.createElement("article");
    card.className = "memory-card";
    card.style.setProperty("--tilt", `${[-2,2,-1,2][i]}deg`);
    card.innerHTML = `<img src="${m.image}" alt="${m.title}" loading="lazy"><h3>${m.title}</h3><p>${m.caption}</p>${audio}`;
    memoryGrid.appendChild(card);
    const player = card.querySelector("audio");
    if (player) {
      audioElements.push(player);
      player.addEventListener("play", () => audioElements.forEach(other => { if (other !== player) other.pause(); }));
    }

    // Add click handler to open the photo viewer modal
    card.addEventListener("click", (e) => {
      if (e.target.tagName === 'IMG' || e.target.parentElement.tagName === 'IMG') {
        openPhotoViewer(i);
      }
    });
  });

  // Photo viewer modal
  function openPhotoViewer(index) {
    // Close any existing modal
    if (activeModal) {
      closePhotoViewer();
    }

    const memory = content.memories[index];
    const { image, title, caption, audio: audioPath } = memory;

    // Create modal overlay
    activeModal = document.createElement("div");
    activeModal.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.9);
      z-index: 1000;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
      color: white;
    `;

    // Create modal content
    const modalContent = document.createElement("div");
    modalContent.style.cssText = `
      max-width: 90%;
      max-height: 90%;
      text-align: center;
      position: relative;
    `;

    // Create close button
    const closeBtn = document.createElement("button");
    closeBtn.innerHTML = "×";
    closeBtn.style.cssText = `
      position: absolute;
      top: 20px;
      right: 20px;
      background: none;
      border: none;
      color: white;
      font-size: 36px;
      cursor: pointer;
      z-index: 10;
    `;
    closeBtn.addEventListener("click", closePhotoViewer);

    // Create image container
    const imgContainer = document.createElement("div");
    imgContainer.style.cssText = `
      width: 100%;
      max-width: 500px;
      max-height: 80vh;
      margin: 20px auto;
      overflow: hidden;
      position: relative;
    `;

    const img = document.createElement("img");
    img.src = image;
    img.alt = title;
    img.style.cssText = `
      width: 100%;
      max-width: 500px;
      max-height: 80vh;
      height: auto;
      object-fit: contain;
      display: block;
      margin: 0 auto;
    `;

    // Create caption
    const captionEl = document.createElement("p");
    captionEl.textContent = caption;
    captionEl.style.cssText = `
      margin: 15px 0 0 0;
      font-size: 18px;
      line-height: 1.6;
      color: #ffd966;
    `;

    // Create audio player
    const audioPlayer = document.createElement("audio");
    audioPlayer.className = "memory-audio";
    audioPlayer.controls = true;
    audioPlayer.preload = "metadata";
    audioPlayer.src = audioPath || `assets/audio/song-0${index + 1}.mp3`;
    audioPlayer.style.cssText = `
      width: 100%;
      max-width: 500px;
      margin: 20px auto 0;
    `;

    // Append elements
    imgContainer.appendChild(img);
    modalContent.appendChild(closeBtn);
    modalContent.appendChild(imgContainer);
    modalContent.appendChild(captionEl);
    modalContent.appendChild(audioPlayer);
    activeModal.appendChild(modalContent);
    document.body.appendChild(activeModal);

    // Play the audio
    if (audioPlayer.src) {
      // Pause any currently playing audio
      audioElements.forEach(a => { if (a !== audioPlayer) a.pause(); });
      activeAudio = audioPlayer;
      audioPlayer.play().catch(() => { /* Autoplay prevented */ });
    }

    // Click outside to close
    activeModal.addEventListener("click", (e) => {
      if (e.target === activeModal) {
        closePhotoViewer();
      }
    });
  }

  function closePhotoViewer() {
    if (activeModal) {
      document.body.removeChild(activeModal);
      activeModal = null;
      if (activeAudio) {
        activeAudio.pause();
        activeAudio.currentTime = 0;
        activeAudio = null;
      }
    }
  }

  // Gift boxes: each can be opened once; completion unlocks next page.
  const giftGrid = document.getElementById("gift-grid");
  const giftNext = document.getElementById("gift-next");
  content.gifts.forEach((gift, i) => {
    const button = document.createElement("button");
    button.className = "gift-card";
    button.type = "button";
    button.setAttribute("aria-label", `Open gift ${i + 1}: ${gift.label}`);
    button.innerHTML = `<span class="gift-art"><span class="gift-box" style="--gift:${gift.color};--ribbon:${gift.ribbon}"></span><span class="gift-bow" style="--ribbon:${gift.ribbon}"></span></span><span class="gift-label">MYSTERY GIFT ${String(i+1).padStart(2,"0")}</span>`;
    button.addEventListener("click", () => {
      if (openedGifts.has(i)) return;
      openedGifts.add(i);
      button.classList.add("opened");
      button.querySelector(".gift-art").insertAdjacentHTML("beforeend", `<span class="gift-reveal">✨</span>`);
      const wish = document.createElement("div");
      wish.className = "wish-pop";
      wish.innerHTML = `<span>${gift.label}</span><p>${gift.wish}</p>`;
      button.appendChild(wish);
      document.getElementById("gift-progress").textContent = `${openedGifts.size} of 5 gifts opened`;
      if (openedGifts.size === content.gifts.length) {
        document.getElementById("final-wish").classList.remove("hidden");
        giftNext.disabled = false;
      }
    });
    giftGrid.appendChild(button);
  });
  giftNext.addEventListener("click", () => { if (openedGifts.size === content.gifts.length) goTo(3); });

  // Lantern press-and-hold. Releasing after the fill completes sends it upward.
  const lantern = document.getElementById("lantern");
  const fill = document.getElementById("hold-fill");
  const instructions = document.getElementById("lantern-instructions");
  const lanternMessage = document.getElementById("lantern-message");
  const letterNext = document.getElementById("letter-next");
  function beginHold(e) {
    if (launched) return;
    e.preventDefault();
    holdStart = Date.now();
    clearInterval(lanternTimer);
    lanternTimer = setInterval(() => {
      holdProgress = Math.min(100, ((Date.now() - holdStart) / 1600) * 100);
      fill.style.width = holdProgress + "%";
      lantern.classList.toggle("lit", holdProgress > 10);
      if (holdProgress >= 100) { clearInterval(lanternTimer); }
    }, 25);
  }
  function endHold() {
    if (!holdStart || launched) return;
    clearInterval(lanternTimer);
    if (holdProgress >= 95) {
      launched = true;
      lantern.classList.add("launched");
      instructions.textContent = "And just like that, your wish is on its way…";
      setTimeout(() => {
        lanternMessage.classList.remove("hidden");
        letterNext.disabled = false;
      }, 2200);
    } else {
      holdProgress = 0;
      fill.style.width = "0%";
      lantern.classList.remove("lit");
      instructions.textContent = "A little longer… press and hold the lantern";
    }
    holdStart = 0;
  }
  lantern.addEventListener("pointerdown", beginHold);
  lantern.addEventListener("pointerup", endHold);
  lantern.addEventListener("pointerleave", endHold);
  lantern.addEventListener("pointercancel", endHold);
  letterNext.addEventListener("click", () => { if (launched) goTo(4); });

  // Personalized letter content is intentionally replaceable in content.js.
  document.getElementById("letter-copy").textContent = content.letter;

  // === PAPER LETTER MODAL (Page 5) ===
  function showLetterModal() {
    const backdrop = document.createElement("div");
    backdrop.className = "letter-modal-backdrop";
    backdrop.innerHTML = `
      <div class="letter-modal">
        <button class="letter-close" aria-label="Close letter">×</button>
        <article class="letter-paper-modal">
          <p class="letter-date">A NOTE FOR THE NEW YEAR</p>
          <h3>Dear Prachi,</h3>
          <p class="letter-body"></p>
          <p class="signature">--, <span>Ayush ♡</span></p>
          <div class="letter-actions">
            <button class="primary-btn" data-action="close">Close</button>
            <button class="primary-btn" data-action="next">Continue <span>↗</span></button>
          </div>
        </article>
      </div>
    `;
    backdrop.querySelector(".letter-body").textContent = content.letter;
    document.getElementById("letter-modal-root").appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add("visible"));

    function closeModal() {
      backdrop.classList.remove("visible");
      setTimeout(() => backdrop.remove(), 320);
    }
    backdrop.querySelector(".letter-close").addEventListener("click", closeModal);
    backdrop.querySelector('[data-action="close"]').addEventListener("click", closeModal);
    backdrop.querySelector('[data-action="next"]').addEventListener("click", () => {
      closeModal();
      goTo(5);
    });
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
  }

  document.getElementById("open-letter").addEventListener("click", () => {
    document.getElementById("envelope").classList.add("open");
    document.getElementById("envelope-wrap").classList.add("opened");
    document.getElementById("open-letter").textContent = "Your letter is open ♡";
    document.getElementById("open-letter").disabled = true;
    showLetterModal();
  });
  const finalMsgEl = document.getElementById("final-message");
  if (finalMsgEl) finalMsgEl.textContent = content.finalMessage;

  // Sound toggle is a session preference; this starter has no forced autoplay.
  document.getElementById("sound-toggle").addEventListener("click", e => {
    soundEnabled = !soundEnabled;
    audioElements.forEach(a => { if (!soundEnabled) a.pause(); });
    e.currentTarget.innerHTML = soundEnabled ? "♫ <span>Sound</span>" : "♪ <span>Muted</span>";
  });

  document.getElementById("replay").addEventListener("click", () => {
    openedGifts.clear();
    giftGrid.innerHTML = "";
    document.getElementById("final-wish").classList.add("hidden");
    document.getElementById("gift-progress").textContent = "0 of 5 gifts opened";
    giftNext.disabled = true;
    launched = false; holdProgress = 0; fill.style.width = "0%";
    lantern.classList.remove("lit","launched");
    lanternMessage.classList.add("hidden");
    letterNext.disabled = true;
    document.getElementById("envelope").classList.remove("open");
    document.getElementById("envelope-wrap").classList.remove("opened");
    document.getElementById("open-letter").disabled = false;
    document.getElementById("open-letter").textContent = "Open your letter";
    // Reset rocket finale
    if (rocket) {
      rocketFired = false; fuseProgress = 0;
      rocket.classList.remove("lit", "launched");
      rocketStage.classList.remove("hidden");
      celebrationWrap.classList.add("hidden");
      rocketHeader.innerHTML = 'Tap & hold the <em>rocket</em>';
    }
    buildGifts();
    goTo(0);
  });
  function buildGifts() {
    // Clear existing gifts
    giftGrid.innerHTML = "";
    content.gifts.forEach((gift, i) => {
      const button = document.createElement("button");
      button.className = "gift-card"; button.type = "button";
      button.setAttribute("aria-label", `Open gift ${i + 1}: ${gift.label}`);
      button.innerHTML = `<span class="gift-art"><span class="gift-box" style="--gift:${gift.color};--ribbon:${gift.ribbon}"></span><span class="gift-bow" style="--ribbon:${gift.ribbon}"></span></span><span class="gift-label">MYSTERY GIFT ${String(i+1).padStart(2,"0")}</span>`;
      button.addEventListener("click", () => {
        if (openedGifts.has(i)) return;
        openedGifts.add(i); button.classList.add("opened");
        const wish = document.createElement("div"); wish.className = "wish-pop";
        wish.innerHTML = `<span>${gift.label}</span><p>${gift.wish}</p>`;
        button.appendChild(wish);
        document.getElementById("gift-progress").textContent = `${openedGifts.size} of 5 gifts opened`;
        if (openedGifts.size === content.gifts.length) {
          document.getElementById("final-wish").classList.remove("hidden"); giftNext.disabled = false;
        }
      });
      giftGrid.appendChild(button);
    });
  }
  // Initialize gift buttons
  buildGifts();

  // Lightweight canvas fireworks, starts only when the final page is visited.
  let fireworksRunning = false;
  function startFireworks() {
    if (fireworksRunning) return;
    fireworksRunning = true;
    const canvas = document.getElementById("fireworks"), ctx = canvas.getContext("2d");
    let w, h, particles = [];
    function resize(){w=canvas.width=canvas.clientWidth*devicePixelRatio;h=canvas.height=canvas.clientHeight*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);}
    resize(); window.addEventListener("resize", resize);
    function burst(x,y){
      const colors=["#f7d98a","#ffffff","#e98c92","#9eb8ff","#f5b96b"];
      for(let i=0;i<55;i++){const a=Math.PI*2*i/55, speed=1+Math.random()*3.5;particles.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:65+Math.random()*25,color:colors[Math.floor(Math.random()*colors.length)]});}
    }
    let frame=0;
    function draw(){
      ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);
      frame++;
      if(frame%42===1) burst(50+Math.random()*(canvas.clientWidth-100),60+Math.random()*(canvas.clientHeight*.55));
      particles=particles.filter(p=>p.life>0);
      particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.025;p.vx*=.99;p.life--;ctx.globalAlpha=Math.max(0,p.life/85);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,2,0,Math.PI*2);ctx.fill();});
      ctx.globalAlpha=1;
      if(current===5) requestAnimationFrame(draw); else fireworksRunning=false;
    }
    draw();
  }

  // === ROCKET FINALE (Page 6): press-and-hold to ignite, launch, explode ===
  const rocket = document.getElementById("rocket-trigger");
  const fuseFill = document.getElementById("fuse-fill");
  const rocketStage = document.getElementById("rocket-stage");
  const celebrationWrap = document.getElementById("celebration-wrap");
  const rocketHeader = document.getElementById("rocket-header");
  let fuseTimer = null, fuseStart = 0, fuseProgress = 0, rocketFired = false;

  function beginIgnite(e) {
    if (rocketFired) return;
    e.preventDefault();
    fuseStart = Date.now();
    rocket.classList.add("lit");
    clearInterval(fuseTimer);
    fuseTimer = setInterval(() => {
      fuseProgress = Math.min(100, ((Date.now() - fuseStart) / 1200) * 100);
      fuseFill.style.width = fuseProgress + "%";
      if (fuseProgress >= 100) clearInterval(fuseTimer);
    }, 25);
  }

  function endIgnite() {
    if (!fuseStart || rocketFired) return;
    clearInterval(fuseTimer);
    if (fuseProgress >= 95) {
      rocketFired = true;
      rocket.classList.remove("lit");
      rocket.classList.add("launched");
      rocketHeader.innerHTML = "Ignition! <em>Blast off…</em>";
      setTimeout(() => triggerCelebration(), 1150);
    } else {
      fuseProgress = 0;
      fuseFill.style.width = "0%";
      rocket.classList.remove("lit");
    }
    fuseStart = 0;
  }

  if (rocket) {
    rocket.addEventListener("pointerdown", beginIgnite);
    rocket.addEventListener("pointerup", endIgnite);
    rocket.addEventListener("pointerleave", endIgnite);
    rocket.addEventListener("pointercancel", endIgnite);
  }

  function triggerCelebration() {
    rocketStage.classList.add("hidden");
    celebrationWrap.classList.remove("hidden");
    document.getElementById("final-wish-text").textContent = content.finalMessage;
    const canvas = document.getElementById("fireworks");
    const ctx = canvas.getContext("2d");
    function resizeCanvas() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const colors = ["#f7d98a", "#ffffff", "#e98c92", "#9eb8ff", "#f5b96b"];
    const cx = canvas.width / 2, cy = canvas.height * 0.42;
    const particles = [];
    for (let i = 0; i < 140; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 11;
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 60 + Math.random() * 50,
        max: 110
      });
    }
    function animate() {
      ctx.fillStyle = "rgba(9,14,32,0.18)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.vx *= 0.99; p.vy *= 0.99;
        p.life--;
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (particles.some(p => p.life > 0)) requestAnimationFrame(animate);
    }
    animate();
  }
})();
