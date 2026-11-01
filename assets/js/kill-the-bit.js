(() => {
  const bits = document.querySelector("#bits");
  const register = document.querySelector("#register");
  const registerMode = document.querySelector("#register-mode");
  const targetCount = document.querySelector("#target-count");
  const message = document.querySelector("#message");
  const start = document.querySelector("#start");
  const reset = document.querySelector("#reset");
  const lampCount = document.querySelector("#lamp-count");
  const lampValue = document.querySelector("#lamp-value");
  const lampControl = document.querySelector("#lamp-control");
  const initial = document.querySelector("#initial-count");
  const initialValue = document.querySelector("#initial-value");
  const openingControl = document.querySelector("#opening-control");
  const speed = document.querySelector("#speed");
  const speedValue = document.querySelector("#speed-value");
  const rateControl = document.querySelector("#rate-control");
  const holdMode = document.querySelector("#hold-mode");
  const toggleMode = document.querySelector("#toggle-mode");
  const runLight = document.querySelector("#run-light");
  const modExtended = document.querySelector("#mod-extended");
  const modRandom = document.querySelector("#mod-random");
  const modRate = document.querySelector("#mod-rate");
  const modInstant = document.querySelector("#mod-instant");
  const modEnding = document.querySelector("#mod-ending");
  const modeState = document.querySelector("#mode-state");
  let cells = [];
  let running = false;
  let timer;
  let controlMode = "hold";

  function applyModifications(rebuild = false) {
    const modified = [
      modExtended,
      modRandom,
      modRate,
      modInstant,
      modEnding,
    ].some((option) => option.checked);
    modeState.textContent = modified ? "MODIFIED MODE" : "DOCUMENTED MODE";
    modeState.classList.toggle("modified", modified);
    lampCount.disabled = !modExtended.checked || running;
    initial.disabled = !modRandom.checked || running;
    speed.disabled = !modRate.checked;
    lampControl.hidden = !modExtended.checked;
    openingControl.hidden = !modRandom.checked;
    rateControl.hidden = !modRate.checked;
    if (!modExtended.checked) lampCount.value = 8;
    if (!modRandom.checked) initial.value = 1;
    if (rebuild) buildPanel(true);
  }

  function buildPanel(announce = false) {
    const total = Number(lampCount.value);
    cells = [...Array(total)].map((_, index) => ({
      index,
      active: false,
      up: false,
      flash: "",
      skipSample: false,
    }));
    bits.style.setProperty("--lamp-count", total);
    bits.style.setProperty(
      "--bits-min-width",
      total > 8 ? `${total * 43 - 5}px` : "0px",
    );
    bits.setAttribute("aria-label", `${total} data switches`);
    bits.innerHTML = cells
      .map(
        ({ index }) =>
          `<div class="bit"><div class="lamp" id="lamp-${index}"></div><button class="toggle" id="toggle-${index}" type="button" aria-label="Toggle D${total - 1 - index}"><span class="handle"></span></button><span class="bit-label">D${total - 1 - index}</span><span class="switch-state" id="state-${index}">DOWN</span></div>`,
      )
      .join("");
    cells.forEach((cell) => {
      cell.lamp = document.querySelector(`#lamp-${cell.index}`);
      cell.toggle = document.querySelector(`#toggle-${cell.index}`);
      cell.state = document.querySelector(`#state-${cell.index}`);
      bindSwitch(cell.toggle, cell.index);
    });
    lampValue.value = total;
    registerMode.textContent =
      total === 8 ? "ALTAIR 8-BIT REGISTER" : `EXTENDED ${total}-BIT REGISTER`;
    initial.max = total;
    if (Number(initial.value) > total) initial.value = total;
    initialValue.value = initial.value;
    resetGame(false);
    if (announce) setMessage("配置已更新。设置起始亮位，然后按 START。");
  }

  function bindSwitch(button, index) {
    const updateSwitch = (up) => {
      if (cells[index]?.toggle === button) setSwitch(index, up);
    };
    button.addEventListener("pointerdown", (event) => {
      if (
        cells[index]?.toggle !== button ||
        event.button !== 0 ||
        controlMode !== "hold"
      )
        return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      updateSwitch(true);
    });
    button.addEventListener("pointerup", (event) => {
      if (controlMode === "hold") updateSwitch(false);
    });
    button.addEventListener("pointercancel", () => updateSwitch(false));
    button.addEventListener("lostpointercapture", () => updateSwitch(false));
    button.addEventListener("keydown", (event) => {
      if (controlMode !== "hold" || !["Enter", " "].includes(event.key)) return;
      event.preventDefault();
      if (!event.repeat) updateSwitch(true);
    });
    button.addEventListener("keyup", (event) => {
      if (controlMode !== "hold" || !["Enter", " "].includes(event.key)) return;
      event.preventDefault();
      updateSwitch(false);
    });
    button.addEventListener("blur", () => {
      if (controlMode === "hold") updateSwitch(false);
    });
    button.addEventListener("click", (event) => {
      if (cells[index]?.toggle !== button) return;
      if (controlMode === "hold") {
        event.preventDefault();
        return;
      }
      updateSwitch(!cells[index].up);
    });
  }

  lampCount.addEventListener("input", () => buildPanel(true));
  initial.addEventListener("input", () => (initialValue.value = initial.value));
  speed.addEventListener("input", () => {
    speedValue.value = `${Number(speed.value).toFixed(2)} Hz`;
  });
  holdMode.addEventListener("click", () => setControlMode("hold"));
  toggleMode.addEventListener("click", () => setControlMode("toggle"));
  start.addEventListener("click", begin);
  reset.addEventListener("click", resetGame);
  [modExtended, modRandom, modRate, modInstant, modEnding].forEach((option) =>
    option.addEventListener("change", () =>
      applyModifications(option === modExtended || option === modRandom),
    ),
  );

  function setControlMode(mode) {
    controlMode = mode;
    cells.forEach((cell) => {
      cell.up = false;
      cell.skipSample = false;
    });
    holdMode.classList.toggle("active", mode === "hold");
    toggleMode.classList.toggle("active", mode === "toggle");
    holdMode.setAttribute("aria-pressed", mode === "hold");
    toggleMode.setAttribute("aria-pressed", mode === "toggle");
    setMessage(
      mode === "hold"
        ? "HOLD 模式：按住拨起，松开回落。"
        : "TOGGLE 模式：点击一次拨起，再点一次回落。",
    );
    render();
  }

  function render() {
    const count = cells.filter((cell) => cell.active).length;
    register.textContent = cells
      .map((cell) => (cell.active ? "1" : "-"))
      .join("");
    targetCount.textContent = `${count} / ${cells.length}`;
    cells.forEach((cell) => {
      cell.lamp.className = `lamp ${cell.active ? "active" : ""} ${cell.flash}`;
      cell.toggle.classList.toggle("up", cell.up);
      cell.toggle.setAttribute("aria-pressed", String(cell.up));
      cell.state.textContent = cell.up ? "UP" : "DOWN";
      cell.state.classList.toggle("up", cell.up);
    });
  }

  function setMessage(text, tone = "") {
    message.textContent = text;
    message.className = `message ${tone}`;
  }
  function setRunning(active) {
    running = active;
    lampCount.disabled = active || !modExtended.checked;
    initial.disabled = active || !modRandom.checked;
    runLight.classList.toggle("paused", !active);
  }

  function shuffle(values) {
    for (let index = values.length - 1; index > 0; index--) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [values[index], values[swapIndex]] = [values[swapIndex], values[index]];
    }
    return values;
  }

  function begin() {
    clearTimeout(timer);
    cells.forEach((cell) => {
      cell.active = false;
      cell.up = false;
      cell.flash = "";
      cell.skipSample = false;
    });
    const positions = modRandom.checked
      ? shuffle([...Array(cells.length).keys()]).slice(0, Number(initial.value))
      : [0];
    positions.forEach((index) => (cells[index].active = true));
    setRunning(true);
    start.textContent = "RESTART";
    setMessage("运行中：把亮灯对应的开关拨到 UP。");
    render();
    if (modEnding.checked && cells.every((cell) => cell.active)) {
      finish(false);
      return;
    }
    scheduleStep();
  }

  function scheduleStep() {
    clearTimeout(timer);
    if (!running || document.hidden) return;
    timer = setTimeout(
      () => {
        step();
        if (running) scheduleStep();
      },
      1000 / (modRate.checked ? Number(speed.value) : 3.1),
    );
  }

  function step() {
    if (!running || document.hidden) return;
    cells.forEach((cell) => (cell.flash = ""));
    let sampledHeldSwitch = false;
    // A switch left UP is sampled again on the next machine cycle, matching
    // the original XOR-with-sense-switches behavior.
    cells.forEach((cell) => {
      if (!cell.up) {
        cell.skipSample = false;
        return;
      }
      if (cell.skipSample) {
        cell.skipSample = false;
        return;
      }
      cell.active = !cell.active;
      cell.flash = cell.active ? "miss" : "hit";
      sampledHeldSwitch = true;
    });
    if (sampledHeldSwitch)
      setMessage("开关仍在 UP：寄存器再次采样。请把开关拨回 DOWN。", "bad");
    if (modEnding.checked && !cells.some((cell) => cell.active)) {
      finish(true);
      render();
      return;
    }
    if (modEnding.checked && cells.every((cell) => cell.active)) {
      finish(false);
      render();
      return;
    }
    const last = cells[cells.length - 1].active;
    for (let index = cells.length - 1; index > 0; index--)
      cells[index].active = cells[index - 1].active;
    cells[0].active = last;
    render();
  }

  function setSwitch(index, up) {
    const cell = cells[index];
    if (!cell || cell.up === up) return;
    cell.up = up;
    if (!up) cell.skipSample = false;
    if (!running || !cell.up || !modInstant.checked) {
      render();
      return;
    }
    // Pointer input is an immediate sense-switch sample. Do not sample the
    // same UP transition again before the register has moved once.
    cell.skipSample = true;
    if (cell.active) {
      cell.active = false;
      cell.flash = "hit";
      setMessage(
        `命中 D${cells.length - 1 - index}：目标已清除。请把开关拨回 DOWN。`,
        "good",
      );
      if (modEnding.checked && !cells.some((target) => target.active))
        finish(true);
    } else {
      cell.active = true;
      cell.flash = "miss";
      setMessage(
        `未命中 D${cells.length - 1 - index}：新增了一个亮位。请把开关拨回 DOWN。`,
        "bad",
      );
      if (modEnding.checked && cells.every((target) => target.active))
        finish(false);
    }
    render();
  }

  function finish(won) {
    clearTimeout(timer);
    setRunning(false);
    setMessage(
      won ? "寄存器已清空：你赢了。" : "寄存器已填满：本局结束。",
      won ? "good" : "bad",
    );
  }

  function resetGame(withMessage = true) {
    clearTimeout(timer);
    setRunning(false);
    cells.forEach((cell) => {
      cell.active = false;
      cell.up = false;
      cell.flash = "";
      cell.skipSample = false;
    });
    start.textContent = "START";
    if (withMessage)
      setMessage("已重置。设置灯数、起始亮位和速率，然后按 START。");
    render();
  }
  function releaseHeldSwitches() {
    if (controlMode !== "hold") return;
    cells.forEach((cell) => {
      cell.up = false;
      cell.skipSample = false;
    });
    render();
  }
  window.addEventListener("blur", releaseHeldSwitches);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearTimeout(timer);
      releaseHeldSwitches();
    } else if (running) {
      scheduleStep();
    }
  });
  buildPanel();
  applyModifications();
})();
