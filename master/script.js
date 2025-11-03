// Estado principal do jogo
const state = {
  numPlayers: 2,
  level: 1,
  maxLevel: 12,
  lives: 3,
  shurikens: 1,
  players: [],
  deck: [],
  table: [],
  running: false,
  gameOver: false
};

// Referências de DOM
let numPlayersSelect;
let livesInput;
let shurikensInput;
let maxLevelInput;
let levelDisplay;
let livesDisplay;
let shurikensDisplay;
let tableDisplay;
let playersContainer;
let messagesBox;
let startGameBtn;
let useShurikenBtn;
let restartBtn;

document.addEventListener("DOMContentLoaded", () => {
  // Pega elementos
  numPlayersSelect = document.getElementById("numPlayers");
  livesInput = document.getElementById("lives");
  shurikensInput = document.getElementById("shurikens");
  maxLevelInput = document.getElementById("maxLevel");
  levelDisplay = document.getElementById("levelDisplay");
  livesDisplay = document.getElementById("livesDisplay");
  shurikensDisplay = document.getElementById("shurikensDisplay");
  tableDisplay = document.getElementById("tableDisplay");
  playersContainer = document.getElementById("playersContainer");
  messagesBox = document.getElementById("messagesBox");
  startGameBtn = document.getElementById("startGameBtn");
  useShurikenBtn = document.getElementById("useShurikenBtn");
  restartBtn = document.getElementById("restartBtn");

  // Eventos
  startGameBtn.addEventListener("click", startGameFromConfig);
  useShurikenBtn.addEventListener("click", onUseShuriken);
  restartBtn.addEventListener("click", resetGameUI);

  addMessage("Defina as configurações e clique em 'Iniciar jogo'.", "info");
});

// Utilidades
function createDeck() {
  const deck = [];
  for (let i = 1; i <= 100; i++) {
    deck.push(i);
  }
  // Embaralhar (Fisher–Yates)
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function startGameFromConfig() {
  state.numPlayers = parseInt(numPlayersSelect.value, 10);
  state.lives = parseInt(livesInput.value, 10) || 3;
  state.shurikens = parseInt(shurikensInput.value, 10) || 1;
  state.maxLevel = parseInt(maxLevelInput.value, 10) || 12;

  state.level = 1;
  state.gameOver = false;
  state.running = true;

  addMessage("Jogo iniciado. Boa sorte!", "success");
  startLevel();
}

function startLevel() {
  state.deck = createDeck();
  state.players = [];
  state.table = [];

  for (let i = 0; i < state.numPlayers; i++) {
    state.players.push({
      id: i + 1,
      name: `Jogador ${i + 1}`,
      hand: []
    });
  }

  // Distribuir cartas: nível = número de cartas por jogador
  for (let c = 0; c < state.level; c++) {
    for (let p = 0; p < state.numPlayers; p++) {
      const card = state.deck.pop();
      state.players[p].hand.push(card);
    }
  }

  // Cada jogador mantém a mão ordenada (como no jogo físico)
  state.players.forEach((player) => {
    player.hand.sort((a, b) => a - b);
  });

  updateStatusUI();
  renderPlayers();
}

function updateStatusUI() {
  levelDisplay.textContent = state.level;
  livesDisplay.textContent = state.lives;
  shurikensDisplay.textContent = state.shurikens;
  tableDisplay.textContent =
    state.table.length > 0
      ? state.table.join(", ")
      : "nenhuma";

  useShurikenBtn.disabled = !state.running || state.shurikens <= 0 || state.gameOver;
  restartBtn.disabled = !state.running;
}

function renderPlayers() {
  playersContainer.innerHTML = "";

  state.players.forEach((player, playerIndex) => {
    const playerDiv = document.createElement("div");
    playerDiv.className = "player";

    const header = document.createElement("div");
    header.className = "player-header";
    header.innerHTML = `
      <span>${player.name}</span>
      <span>${player.hand.length} carta(s)</span>
    `;

    const cardsDiv = document.createElement("div");
    cardsDiv.className = "player-cards";

    player.hand.forEach((cardValue, cardIndex) => {
      const btn = document.createElement("button");
      btn.className = "card-button";
      btn.textContent = cardValue;
      btn.dataset.playerIndex = String(playerIndex);
      btn.dataset.cardIndex = String(cardIndex);
      btn.addEventListener("click", onCardClick);
      btn.disabled = state.gameOver || !state.running;
      cardsDiv.appendChild(btn);
    });

    playerDiv.appendChild(header);
    playerDiv.appendChild(cardsDiv);
    playersContainer.appendChild(playerDiv);
  });
}

function onCardClick(event) {
  if (!state.running || state.gameOver) {
    return;
  }

  const button = event.target;
  const playerIndex = parseInt(button.dataset.playerIndex, 10);
  const cardIndex = parseInt(button.dataset.cardIndex, 10);

  const player = state.players[playerIndex];
  const cardValue = player.hand[cardIndex];

  playCard(playerIndex, cardIndex, cardValue);
}

function playCard(playerIndex, cardIndex, cardValue) {
  // Verifica se existe alguma carta menor ainda na mão de qualquer jogador
  const hadLowerCards = state.players.some((p) =>
    p.hand.some((v) => v < cardValue)
  );

  // Remove a carta jogada da mão do jogador
  state.players[playerIndex].hand.splice(cardIndex, 1);
  state.table.push(cardValue);
  state.table.sort((a, b) => a - b);

  if (hadLowerCards) {
    // Perde vida e remove todas as cartas menores que cardValue
    state.lives -= 1;

    state.players.forEach((p) => {
      p.hand = p.hand.filter((v) => v >= cardValue);
    });

    addMessage(
      `Erro! Existiam cartas menores que ${cardValue}. Você perdeu 1 vida.`,
      "error"
    );

    if (state.lives <= 0) {
      state.lives = 0;
      gameOver(false);
      return;
    }
  } else {
    addMessage(`Carta ${cardValue} correta!`, "success");
  }

  // Verifica se ainda há cartas nas mãos
  const anyCardsLeft = state.players.some((p) => p.hand.length > 0);

  if (!anyCardsLeft) {
    // Nível concluído
    if (state.level >= state.maxLevel) {
      gameOver(true);
    } else {
      state.level += 1;
      addMessage(
        `Nível concluído! Preparando nível ${state.level}...`,
        "info"
      );
      updateStatusUI();
      renderPlayers();
      setTimeout(() => {
        startLevel();
      }, 800);
      return;
    }
  }

  updateStatusUI();
  renderPlayers();
}

function onUseShuriken() {
  if (!state.running || state.gameOver) return;
  if (state.shurikens <= 0) return;

  // Remove a menor carta de cada jogador (se existir)
  const reveladas = [];

  state.players.forEach((p) => {
    if (p.hand.length > 0) {
      const lowest = p.hand[0];
      p.hand.splice(0, 1);
      reveladas.push(lowest);
    }
  });

  if (reveladas.length === 0) {
    addMessage("Não havia cartas nas mãos para usar a estrela.", "warning");
    return;
  }

  reveladas.sort((a, b) => a - b);
  state.table = state.table.concat(reveladas).sort((a, b) => a - b);
  state.shurikens -= 1;

  addMessage(
    `Estrela usada! Menores cartas reveladas: ${reveladas.join(", ")}.`,
    "warning"
  );

  updateStatusUI();
  renderPlayers();
}

function gameOver(victory) {
  state.gameOver = true;
  state.running = false;

  if (victory) {
    addMessage(
      "Parabéns! Vocês completaram todos os níveis. Jogo vencido!",
      "success"
    );
  } else {
    addMessage("Acabaram as vidas. Game over.", "error");
  }

  updateStatusUI();
  renderPlayers();
}

function resetGameUI() {
  state.level = 1;
  state.lives = parseInt(livesInput.value, 10) || 3;
  state.shurikens = parseInt(shurikensInput.value, 10) || 1;
  state.maxLevel = parseInt(maxLevelInput.value, 10) || 12;
  state.gameOver = false;
  state.running = true;

  messagesBox.innerHTML = "";
  addMessage("Jogo reiniciado.", "info");
  startLevel();
}

function addMessage(text, type) {
  const line = document.createElement("div");
  line.className = "message-line";

  let cssClass = "message-info";
  if (type === "warning") cssClass = "message-warning";
  if (type === "error") cssClass = "message-error";
  if (type === "success") cssClass = "message-success";

  line.innerHTML = `<span class="${cssClass}">${text}</span>`;
  messagesBox.appendChild(line);
  messagesBox.scrollTop = messagesBox.scrollHeight;
}
