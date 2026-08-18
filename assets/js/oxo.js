(() => {
  const boardElement = document.querySelector("#board");
  const dial = document.querySelector("#dial");
  const selection = document.querySelector("#selection");
  const turnLabel = document.querySelector("#turn-label");
  const message = document.querySelector("#message");
  const commit = document.querySelector("#commit");
  const reset = document.querySelector("#reset");
  const playerFirstButton = document.querySelector("#player-first");
  const edsacFirstButton = document.querySelector("#edsac-first");
  const easyAi = document.querySelector("#easy-ai");
  const directInput = document.querySelector("#direct-input");
  const hint = document.querySelector("#hint");
  const modeState = document.querySelector("#mode-state");
  let cells = Array(9).fill("");
  let selected = 5;
  let playerTurn = true;
  let playerFirst = true;
  let finished = false;
  let dialReady = true;
  let dialTimer;
  let computerTimer;

  const wins = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  const setMessage = (text, tone = "") => {
    message.textContent = text;
    message.className = `message ${tone}`;
  };
  const winner = (state) =>
    wins
      .find(
        (line) =>
          state[line[0]] &&
          state[line[0]] === state[line[1]] &&
          state[line[1]] === state[line[2]],
      )
      ?.map((index) => state[index])?.[0] || "";
  const openMoves = (state) =>
    state
      .map((cell, index) => (cell ? null : index))
      .filter((index) => index !== null);
  function score(state) {
    const result = winner(state);
    return result === "O" ? 10 : result === "X" ? -10 : 0;
  }
  function minimax(state, maximizing) {
    const result = score(state);
    if (result || state.every(Boolean)) return result;
    const scores = openMoves(state).map((index) => {
      const next = [...state];
      next[index] = maximizing ? "O" : "X";
      return minimax(next, !maximizing);
    });
    return maximizing ? Math.max(...scores) : Math.min(...scores);
  }
  function bestMove(mark = "O") {
    const maximizing = mark === "O";
    return openMoves(cells)
      .map((index) => {
        const trial = [...cells];
        trial[index] = mark;
        return { index, value: minimax(trial, !maximizing) };
      })
      .sort((a, b) => (maximizing ? b.value - a.value : a.value - b.value))[0]
      ?.index;
  }
  function updateMode() {
    const modified = easyAi.checked || directInput.checked || hint.checked;
    modeState.textContent = modified ? "MODIFIED MODE" : "DOCUMENTED MODE";
    modeState.classList.toggle("modified", modified);
  }

  function render() {
    const hintedMove =
      hint.checked && playerTurn && !finished ? bestMove("X") : -1;
    boardElement.innerHTML = cells
      .map(
        (mark, index) =>
          `<button class="crt-cell ${mark ? `mark-${mark.toLowerCase()}` : ""}" type="button" aria-label="位置 ${index + 1}${mark ? `，${mark}` : "，空"}" ${!directInput.checked || mark || !playerTurn || finished ? "disabled" : ""}>${mark || (hintedMove === index ? "·" : "")}</button>`,
      )
      .join("");
    boardElement.querySelectorAll("button").forEach((button, index) =>
      button.addEventListener("click", () => {
        selected = index + 1;
        submitMove(true);
      }),
    );
    selection.textContent = `POSITION ${selected}`;
    turnLabel.textContent = finished
      ? "GAME COMPLETE"
      : playerTurn
        ? "PLAYER TO MOVE"
        : "EDSAC COMPUTING";
    commit.disabled =
      finished || !playerTurn || !dialReady || Boolean(cells[selected - 1]);
    playerFirstButton.classList.toggle("primary", playerFirst);
    edsacFirstButton.classList.toggle("primary", !playerFirst);
    [...dial.querySelectorAll("button")].forEach((button) =>
      button.setAttribute(
        "aria-pressed",
        Number(button.dataset.position) === selected,
      ),
    );
  }

  function finishIfNeeded() {
    const result = winner(cells);
    if (result || cells.every(Boolean)) {
      finished = true;
      setMessage(
        result === "X"
          ? "你赢了：三个 X 连成一线。"
          : result === "O"
            ? "EDSAC 赢了：三个 O 连成一线。"
            : "和局：棋盘已填满。",
        result === "X" ? "good" : "bad",
      );
      render();
      return true;
    }
    return false;
  }

  function computerMove() {
    if (finished || playerTurn) return;
    const open = openMoves(cells);
    const move = easyAi.checked
      ? open[Math.floor(Math.random() * open.length)]
      : bestMove("O");
    cells[move] = "O";
    playerTurn = true;
    if (!finishIfNeeded()) {
      setMessage("轮到你：在拨号盘选择空位。");
      render();
    }
  }

  for (let position = 1; position <= 9; position += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dial-number";
    button.dataset.position = position;
    button.style.setProperty("--a", `${(position - 1) * 40}deg`);
    button.textContent = position;
    button.setAttribute("aria-label", `选择位置 ${position}`);
    button.addEventListener("click", () => {
      if (finished || !playerTurn || !dialReady) return;
      selected = position;
      dialReady = false;
      dial.classList.add("dialing");
      setMessage(`正在拨号：位置 ${position}……`);
      render();
      window.clearTimeout(dialTimer);
      dialTimer = window.setTimeout(() => {
        dialReady = true;
        dial.classList.remove("dialing");
        if (!finished && playerTurn && selected === position)
          setMessage(`位置 ${position} 已就绪。按 COMMIT MOVE 落下 X。`);
        render();
      }, 360);
    });
    dial.append(button);
  }
  const center = document.createElement("div");
  center.className = "dial-center";
  center.textContent = "OXO";
  dial.append(center);
  function submitMove(direct = false) {
    const index = selected - 1;
    if (finished || !playerTurn || cells[index] || (!direct && !dialReady))
      return;
    cells[index] = "X";
    playerTurn = false;
    if (finishIfNeeded()) return;
    setMessage("EDSAC 正在计算……");
    render();
    window.clearTimeout(computerTimer);
    computerTimer = window.setTimeout(computerMove, 520);
  }
  commit.addEventListener("click", () => submitMove());
  function newGame() {
    window.clearTimeout(dialTimer);
    window.clearTimeout(computerTimer);
    cells = Array(9).fill("");
    selected = 5;
    playerTurn = playerFirst;
    finished = false;
    dialReady = true;
    dial.classList.remove("dialing");
    setMessage(
      playerFirst
        ? "新局开始：选择位置后按 COMMIT MOVE 落下 X。"
        : "EDSAC 正在计算……",
    );
    render();
    if (!playerFirst) computerTimer = window.setTimeout(computerMove, 520);
  }
  reset.addEventListener("click", newGame);
  playerFirstButton.addEventListener("click", () => {
    playerFirst = true;
    newGame();
  });
  edsacFirstButton.addEventListener("click", () => {
    playerFirst = false;
    newGame();
  });
  [easyAi, directInput, hint].forEach((option) =>
    option.addEventListener("change", () => {
      updateMode();
      render();
    }),
  );
  updateMode();
  render();
})();
