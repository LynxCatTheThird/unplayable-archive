(() => {
  const lampsElement = document.querySelector("#nim-lamps");
  const selectedState = document.querySelector("#selected-state");
  const turnLabel = document.querySelector("#turn-label");
  const remove = document.querySelector("#remove");
  const reset = document.querySelector("#reset");
  const message = document.querySelector("#message");
  const hintValue = document.querySelector("#nim-hint-value");
  const modReverse = document.querySelector("#mod-reverse");
  const modHint = document.querySelector("#mod-hint");
  const modCasual = document.querySelector("#mod-casual");
  const modeState = document.querySelector("#mode-state");
  const initialRows = [1, 3, 5, 7];
  let rows = [...initialRows],
    selected = new Set(),
    activeRow = null,
    playerTurn = true,
    finished = false,
    computerTimer;
  const setMessage = (text, tone = "") => {
    message.textContent = text;
    message.className = `message ${tone}`;
  };
  const total = () => rows.reduce((sum, count) => sum + count, 0);
  const xorValue = () => rows.reduce((value, count) => value ^ count, 0);
  function updateMode() {
    const modified = modReverse.checked || modHint.checked || modCasual.checked;
    modeState.textContent = modified
      ? "MODIFIED MODE"
      : "TEACHING CONFIGURATION";
    modeState.classList.toggle("modified", modified);
  }
  const banks = initialRows.map((_, row) => {
    const container = document.createElement("div");
    container.className = "nim-row";
    const label = document.createElement("span");
    label.className = "nim-row-label";
    const lamps = document.createElement("div");
    lamps.className = "nim-row-lamps";
    container.append(label, lamps);
    lampsElement.append(container);
    return { label, lamps, buttons: [] };
  });
  lampsElement.addEventListener("click", (event) => {
    const button = event.target.closest(".nim-lamp");
    if (button && lampsElement.contains(button))
      selectLamp(Number(button.dataset.row), Number(button.dataset.lamp));
  });
  function render() {
    banks.forEach((bank, row) => {
      const count = rows[row];
      bank.label.textContent = `BANK ${String(row + 1).padStart(2, "0")} / ${count} LIVE`;
      while (bank.buttons.length > count) bank.buttons.pop().remove();
      while (bank.buttons.length < count) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.row = row;
        button.dataset.lamp = bank.buttons.length;
        bank.lamps.append(button);
        bank.buttons.push(button);
      }
      bank.buttons.forEach((button, lamp) => {
        const chosen = selected.has(`${row}:${lamp}`);
        button.className = `nim-lamp ${chosen ? "selected" : "on"}`;
        button.setAttribute("aria-pressed", String(chosen));
        button.setAttribute(
          "aria-label",
          `第 ${row + 1} 行，第 ${lamp + 1} 盏灯${chosen ? "，已选择" : ""}`,
        );
        button.disabled = !playerTurn || finished;
      });
    });
    const count = selected.size;
    selectedState.textContent = count
      ? `BANK ${String(activeRow + 1).padStart(2, "0")} / ${count} LAMP${count === 1 ? "" : "S"} SELECTED`
      : "NO LAMPS SELECTED";
    hintValue.hidden = !modHint.checked;
    const largeRows = rows.filter((count) => count > 1).length;
    hintValue.textContent =
      modReverse.checked && largeRows <= 1
        ? "反向规则：把单灯行数留成奇数"
        : `行数量异或值 = ${xorValue()}`;
    turnLabel.textContent = finished
      ? "GAME COMPLETE"
      : playerTurn
        ? "YOUR TURN"
        : "NIMROD COMPUTING";
    remove.disabled = !playerTurn || !count || finished;
  }
  function selectLamp(row, lamp) {
    if (
      !playerTurn ||
      finished ||
      !Number.isInteger(row) ||
      !Number.isInteger(lamp) ||
      row < 0 ||
      row >= rows.length ||
      lamp < 0 ||
      lamp >= rows[row]
    )
      return;
    const key = `${row}:${lamp}`;
    if (activeRow !== null && activeRow !== row) {
      setMessage("一次只能操作一行：请取消当前选择，或选择同一行的灯。", "bad");
      return;
    }
    if (selected.has(key)) selected.delete(key);
    else {
      selected.add(key);
      activeRow = row;
    }
    if (!selected.size) activeRow = null;
    setMessage(
      selected.size
        ? "已选好：按 REMOVE SELECTED 移除亮灯。"
        : "请选择同一行的一盏或多盏红灯。",
    );
    render();
  }
  function finish(winner) {
    finished = true;
    const actualWinner = modReverse.checked
      ? winner === "player"
        ? "machine"
        : "player"
      : winner;
    setMessage(
      actualWinner === "player"
        ? "你赢了：灯阵已经清空。"
        : "NIMROD 赢了：灯阵已经清空。",
      actualWinner === "player" ? "good" : "bad",
    );
    render();
  }
  function nimMove() {
    computerTimer = undefined;
    if (finished || playerTurn) return;
    const xor = rows.reduce((value, count) => value ^ count, 0);
    let row = -1,
      next = 0;
    if (modCasual.checked) {
      const availableRows = rows
        .map((count, index) => (count ? index : null))
        .filter((index) => index !== null);
      row = availableRows[Math.floor(Math.random() * availableRows.length)];
      next = Math.floor(Math.random() * rows[row]);
    } else if (
      modReverse.checked &&
      rows.filter((count) => count > 1).length === 1
    ) {
      row = rows.findIndex((count) => count > 1);
      const singleRows = rows.filter((count) => count === 1).length;
      next = singleRows % 2 === 0 ? 1 : 0;
    } else if (xor) {
      row = rows.findIndex((count) => (count ^ xor) < count);
      next = rows[row] ^ xor;
    } else {
      row = rows.findIndex(Boolean);
      next = Math.max(0, rows[row] - 1);
    }
    const removed = rows[row] - next;
    rows[row] = next;
    playerTurn = true;
    if (!total()) {
      finish("machine");
      return;
    }
    setMessage(`NIMROD 从第 ${row + 1} 行移除了 ${removed} 盏灯。轮到你。`);
    render();
  }
  remove.addEventListener("click", () => {
    if (!selected.size || !playerTurn || finished) return;
    rows[activeRow] -= selected.size;
    selected.clear();
    activeRow = null;
    playerTurn = false;
    if (!total()) {
      finish("player");
      return;
    }
    setMessage("NIMROD 正在计算……");
    render();
    window.clearTimeout(computerTimer);
    computerTimer = window.setTimeout(nimMove, 650);
  });
  function newGame() {
    window.clearTimeout(computerTimer);
    rows = [...initialRows];
    selected.clear();
    activeRow = null;
    playerTurn = true;
    finished = false;
    setMessage("新局开始：请选择一行中的灯。");
    render();
  }
  reset.addEventListener("click", newGame);
  [modReverse, modHint, modCasual].forEach((option) =>
    option.addEventListener("change", () => {
      updateMode();
      if (option === modReverse) newGame();
      else render();
    }),
  );
  updateMode();
  render();
})();
