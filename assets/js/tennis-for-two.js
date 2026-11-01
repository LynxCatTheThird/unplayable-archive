(() => {
  const canvas = document.querySelector("#court");
  const context = canvas.getContext("2d");
  const leftAngle = document.querySelector("#left-angle");
  const rightAngle = document.querySelector("#right-angle");
  const leftValue = document.querySelector("#left-value");
  const rightValue = document.querySelector("#right-value");
  const leftButton = document.querySelector("#strike-left");
  const rightButton = document.querySelector("#strike-right");
  const centralServe = document.querySelector("#central-serve");
  const serveLeft = document.querySelector("#serve-left");
  const serveRight = document.querySelector("#serve-right");
  const message = document.querySelector("#message");
  const stateLabel = document.querySelector("#state-label");
  const scoreboard = document.querySelector("#scoreboard");
  const leftScore = document.querySelector("#score-left");
  const rightScore = document.querySelector("#score-right");
  const modScore = document.querySelector("#mod-score");
  const modMatchScore = document.querySelector("#mod-match-score");
  const modWalls = document.querySelector("#mod-walls");
  const modServe = document.querySelector("#mod-serve");
  const modCrossover = document.querySelector("#mod-crossover");
  const handoffDelayControl = document.querySelector("#handoff-delay-control");
  const handoffDelay = document.querySelector("#handoff-delay");
  const handoffDelayValue = document.querySelector("#handoff-delay-value");
  const modeState = document.querySelector("#mode-state");
  const court = {
    width: 1000,
    height: 370,
    ground: 314,
    netX: 500,
    netHeight: 82,
  };
  const launchSpeed = 430,
    returnSpeed = 450;
  let ball = null,
    scores = [0, 0],
    points = [0, 0],
    games = [0, 0],
    lastTime = null,
    animationFrame = null,
    pendingHandoff = null;
  let trail = [];
  const scoringMode = () =>
    modMatchScore.checked ? "match" : modScore.checked ? "rally" : "none";
  let previousScoringMode = scoringMode();

  function animate() {
    if (animationFrame === null && !document.hidden)
      animationFrame = requestAnimationFrame(frame);
  }
  function resetRally() {
    cancelAnimationFrame(animationFrame);
    animationFrame = null;
    lastTime = null;
    clearHandoff();
    ball = null;
    trail = [];
    stateLabel.textContent = "READY";
    draw();
  }

  function draw() {
    context.fillStyle = "#050908";
    context.fillRect(0, 0, court.width, court.height);
    context.strokeStyle = "#72dd92";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(55, court.ground);
    context.lineTo(945, court.ground);
    context.stroke();
    context.strokeStyle = "#baffca";
    context.beginPath();
    context.moveTo(court.netX, court.ground);
    context.lineTo(court.netX, court.ground - court.netHeight);
    context.stroke();
    context.fillStyle = "#7fdc97";
    context.font = "16px Courier New";
    context.fillText("P1", 94, court.ground + 27);
    context.fillText("P2", 880, court.ground + 27);
    context.shadowColor = "#c7ffcf";
    context.shadowBlur = 10;
    context.fillStyle = "#baffca";
    for (const trace of trail) {
      context.globalAlpha = trace.life * 0.42;
      context.beginPath();
      context.arc(trace.x, trace.y, 3, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    context.shadowBlur = 0;
    if (ball) {
      context.shadowColor = "#c7ffcf";
      context.shadowBlur = 14;
      context.fillStyle = "#eaffed";
      context.beginPath();
      context.arc(ball.x, ball.y, 6, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;
    }
  }
  function setMessage(text, tone = "") {
    message.textContent = text;
    message.className = `message ${tone}`;
  }
  function updateLabels() {
    leftValue.value = `${leftAngle.value}°`;
    rightValue.value = `${rightAngle.value}°`;
  }
  function clearHandoff() {
    pendingHandoff = null;
  }
  function matchPointLabel(player) {
    const other = 1 - player;
    if (points[player] >= 4 && points[player] > points[other]) return "AD";
    if (points[player] >= 3) return "40";
    return ["0", "15", "30"][points[player]] || "40";
  }
  function updateScoreboard() {
    if (modMatchScore.checked) {
      leftScore.textContent = `${games[0]}·${matchPointLabel(0)}`;
      rightScore.textContent = `${games[1]}·${matchPointLabel(1)}`;
    } else {
      leftScore.textContent = scores[0];
      rightScore.textContent = scores[1];
    }
  }
  function resetScores() {
    scores = [0, 0];
    points = [0, 0];
    games = [0, 0];
    updateScoreboard();
  }
  function awardMatchPoint(player) {
    const other = 1 - player;
    if (points[player] >= 3 && points[other] >= 3) {
      if (points[player] === points[other]) {
        points[player] = 4;
        points[other] = 3;
      } else if (points[player] > points[other]) {
        games[player] += 1;
        points = [0, 0];
      } else {
        points[0] = 3;
        points[1] = 3;
      }
      return;
    }
    points[player] += 1;
    if (points[player] >= 4 && points[player] >= points[other] + 2) {
      games[player] += 1;
      points = [0, 0];
    }
  }
  function updateMode() {
    const modified =
      modScore.checked ||
      modMatchScore.checked ||
      modWalls.checked ||
      modServe.checked ||
      modCrossover.checked;
    modeState.textContent = modified ? "MODIFIED MODE" : "HISTORICAL CONTROLS";
    modeState.classList.toggle("modified", modified);
    scoreboard.hidden = !modScore.checked && !modMatchScore.checked;
    centralServe.hidden = !modServe.checked;
    handoffDelayControl.hidden = !modCrossover.checked;
    handoffDelay.disabled = !modCrossover.checked;
    handoffDelayValue.value = `${handoffDelay.value} ms`;
    handoffDelayValue.textContent = `${handoffDelay.value} ms`;
    const mode = scoringMode();
    if (previousScoringMode !== mode) {
      resetScores();
      resetRally();
      previousScoringMode = mode;
      setMessage("计分模式已切换，比分归零。按 STRIKE 开始新回合。");
    }
    if (!modCrossover.checked) clearHandoff();
  }
  function queueHandoff(target) {
    const delay = Number(handoffDelay.value);
    pendingHandoff = { flight: ball, target, remaining: delay / 1000 };
    setMessage(`球已越过球网，${delay} 毫秒后换手。`);
  }
  function advanceHandoff(dt) {
    if (!pendingHandoff) return;
    if (pendingHandoff.flight !== ball || !ball) {
      clearHandoff();
      return;
    }
    pendingHandoff.remaining -= dt;
    if (pendingHandoff.remaining <= 0) {
      ball.owner = pendingHandoff.target;
      setMessage(`球越过球网，控制权交给玩家 ${ball.owner + 1}。`);
      clearHandoff();
    }
  }
  function serveBall(owner = 0, central = false) {
    if (ball) return;
    clearHandoff();
    const fromLeft = owner === 0,
      angle =
        (Number(fromLeft ? leftAngle.value : rightAngle.value) * Math.PI) / 180;
    ball = {
      x: central ? court.netX + (fromLeft ? -6 : 6) : fromLeft ? 190 : 810,
      y: central ? court.ground - court.netHeight - 10 : court.ground - 10,
      vx: (fromLeft ? 1 : -1) * Math.cos(angle) * launchSpeed,
      vy: -Math.sin(angle) * launchSpeed,
      owner,
      lastHitter: owner,
    };
    animate();
    stateLabel.textContent = "BALL IN FLIGHT";
    setMessage(
      central
        ? `中央${fromLeft ? "向右" : "向左"}发球：观察球路，等球进入你的一侧。`
        : "观察球路：等球进入你的一侧再击球。",
    );
  }
  function score(pointFor) {
    clearHandoff();
    if (modMatchScore.checked) awardMatchPoint(pointFor);
    else scores[pointFor] += 1;
    updateScoreboard();
    ball = null;
    stateLabel.textContent = "POINT COMPLETE";
    setMessage(`玩家 ${pointFor + 1} 得分。准备好后按 STRIKE 发球。`, "good");
  }
  function endOutOfCourt() {
    if (modScore.checked || modMatchScore.checked) {
      score(1 - ball.lastHitter);
      return;
    }
    clearHandoff();
    ball = null;
    stateLabel.textContent = "BALL OUT";
    setMessage("球已离开可见球场。任一侧按 STRIKE 重新发球。", "bad");
  }
  function strike(player) {
    if (!ball) {
      serveBall(player);
      return;
    }
    if (!modScore.checked && !modMatchScore.checked && ball.owner !== player) {
      setMessage(`当前由玩家 ${ball.owner + 1} 控制。`, "bad");
      return;
    }
    const onOwnSide =
      player === 0 ? ball.x < court.netX - 35 : ball.x > court.netX + 35;
    const closeEnough = ball.y > court.ground - 118;
    if (!onOwnSide || !closeEnough) {
      setMessage("没有击中：等球在你的一侧下落时再按 STRIKE。", "bad");
      return;
    }
    const fromLeft = player === 0,
      angle =
        (Number(fromLeft ? leftAngle.value : rightAngle.value) * Math.PI) / 180;
    ball.vx = (fromLeft ? 1 : -1) * Math.cos(angle) * returnSpeed;
    ball.vy = -Math.sin(angle) * returnSpeed;
    clearHandoff();
    ball.owner = player;
    ball.lastHitter = player;
    setMessage(`玩家 ${player + 1} 击球。`);
  }
  function frame(time) {
    animationFrame = null;
    if (document.hidden) {
      lastTime = null;
      return;
    }
    const dt =
      lastTime === null ? 0 : Math.min((time - lastTime) / 1000, 0.033);
    lastTime = time;
    trail = trail.filter((trace) => (trace.life -= dt / 0.34) > 0);
    advanceHandoff(dt);
    if (ball) {
      const previousX = ball.x;
      ball.vy += 420 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      const outsideCourt = ball.x < 55 || ball.x > 945;
      if (outsideCourt && modWalls.checked) {
        ball.vx *= -1;
        ball.x = Math.max(55, Math.min(945, ball.x));
      } else if (outsideCourt) endOutOfCourt();
      if (ball) {
        const crossedNet =
          (previousX < court.netX && ball.x >= court.netX) ||
          (previousX > court.netX && ball.x <= court.netX);
        const hitsNet = crossedNet && ball.y > court.ground - court.netHeight;
        if (hitsNet) {
          ball.vx *= -0.56;
          ball.x = court.netX + (ball.vx > 0 ? 6 : -6);
        }
        if (modCrossover.checked && crossedNet && !hitsNet)
          queueHandoff(ball.x < court.netX ? 0 : 1);
        if (ball.y >= court.ground) {
          if (modScore.checked || modMatchScore.checked)
            score(ball.x < court.netX ? 1 : 0);
          else {
            clearHandoff();
            ball.y = court.ground;
            ball.vy = -Math.abs(ball.vy) * 0.72;
            ball.owner = ball.x < court.netX ? 0 : 1;
            setMessage(`球触底，控制权交给玩家 ${ball.owner + 1}。`);
          }
        }
      }
      if (ball) trail.push({ x: ball.x, y: ball.y, life: 1 });
    }
    draw();
    if (ball || trail.length) animate();
    else lastTime = null;
  }
  leftAngle.addEventListener("input", updateLabels);
  rightAngle.addEventListener("input", updateLabels);
  leftButton.addEventListener("click", () => strike(0));
  rightButton.addEventListener("click", () => strike(1));
  serveLeft.addEventListener("click", () => serveBall(1, true));
  serveRight.addEventListener("click", () => serveBall(0, true));
  modScore.addEventListener("change", () => {
    if (modScore.checked) modMatchScore.checked = false;
    updateMode();
  });
  modMatchScore.addEventListener("change", () => {
    if (modMatchScore.checked) modScore.checked = false;
    updateMode();
  });
  [modWalls, modServe, modCrossover].forEach((option) =>
    option.addEventListener("change", updateMode),
  );
  handoffDelay.addEventListener("input", updateMode);
  window.addEventListener("keydown", (event) => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.target.closest?.(
        "input, textarea, select, [contenteditable]:not([contenteditable='false'])",
      )
    )
      return;
    const key = event.key.toLowerCase();
    if (!["a", "d", "w", "j", "l", "i"].includes(key)) return;
    event.preventDefault();
    if (key === "a")
      leftAngle.value = Math.max(
        Number(leftAngle.min),
        Number(leftAngle.value) - 2,
      );
    if (key === "d")
      leftAngle.value = Math.min(
        Number(leftAngle.max),
        Number(leftAngle.value) + 2,
      );
    if (key === "j")
      rightAngle.value = Math.max(
        Number(rightAngle.min),
        Number(rightAngle.value) - 2,
      );
    if (key === "l")
      rightAngle.value = Math.min(
        Number(rightAngle.max),
        Number(rightAngle.value) + 2,
      );
    if (key === "w" && !event.repeat) strike(0);
    if (key === "i" && !event.repeat) strike(1);
    updateLabels();
  });
  document.addEventListener("visibilitychange", () => {
    lastTime = null;
    if (document.hidden) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    } else if (ball || trail.length) {
      animate();
    }
  });
  updateLabels();
  updateMode();
  draw();
})();
