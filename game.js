const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

// ==========================================
// 1. CARREGAMENTO DE IMAGENS (COM FALLBACK)
// ==========================================
function carregarImagem(caminho) {
  const img = new Image();
  img.carregada = false;
  img.onload = () => { img.carregada = true; };
  img.src = caminho;
  return img;
}

const fundoSprite = carregarImagem("assets/fundo.png");
const obstaculoChaoSprite = carregarImagem("assets/obstaculo_chao.png");
const obstaculoArSprite = carregarImagem("assets/obstaculo_ar.png");

const personagens = {
  1: {
    nome: "PERSONAGEM 1",
    anda: [
      carregarImagem("assets/p1_anda1.png"),
      carregarImagem("assets/p1_anda2.png")
    ],
    abaixa: carregarImagem("assets/p1_abaixa.png"),
    corFallback: "#9d4edd"
  },
  2: {
    nome: "PERSONAGEM 2",
    anda: [
      carregarImagem("assets/p2_anda1.png"),
      carregarImagem("assets/p2_anda2.png")
    ],
    abaixa: carregarImagem("assets/p2_abaixa.png"),
    corFallback: "#e63946"
  }
};

// 5 objetos específicos da Personagem 1 e 5 específicos da Personagem 2
const objetosPorPersonagem = {
  1: [
    { nome: "Obj 1-A", img: carregarImagem("assets/p1_obj1.png"), pontos: 100, poder: null, cor: "#c77dff" },
    { nome: "Obj 1-B", img: carregarImagem("assets/p1_obj2.png"), pontos: 150, poder: "ESCUDO", cor: "#9d4edd" },
    { nome: "Obj 1-C", img: carregarImagem("assets/p1_obj3.png"), pontos: 200, poder: "DEATH_NOTE", cor: "#e63946" },
    { nome: "Obj 1-D", img: carregarImagem("assets/p1_obj4.png"), pontos: 120, poder: null, cor: "#7b2cbf" },
    { nome: "Obj 1-E", img: carregarImagem("assets/p1_obj5.png"), pontos: 250, poder: "VIDA", cor: "#ff758f" }
  ],
  2: [
    { nome: "Obj 2-A", img: carregarImagem("assets/p2_obj1.png"), pontos: 100, poder: null, cor: "#ff4d6d" },
    { nome: "Obj 2-B", img: carregarImagem("assets/p2_obj2.png"), pontos: 150, poder: "ESCUDO", cor: "#c9184a" },
    { nome: "Obj 2-C", img: carregarImagem("assets/p2_obj3.png"), pontos: 200, poder: "DEATH_NOTE", cor: "#ffffff" },
    { nome: "Obj 2-D", img: carregarImagem("assets/p2_obj4.png"), pontos: 120, poder: null, cor: "#a4133c" },
    { nome: "Obj 2-E", img: carregarImagem("assets/p2_obj5.png"), pontos: 250, poder: "VIDA", cor: "#e0aaff" }
  ]
};

// ==========================================
// 2. ESTADOS DO JOGO
// ==========================================
// "ABERTURA" -> Tela inicial com botão JOGAR
// "SELECAO"  -> Tela com 2 blocos para escolher a personagem
// "JOGANDO"  -> Corrida infinita estilo Dino + Mario
// "GAMEOVER" -> Tela de derrota com pontuação e botões
let estadoJogo = "ABERTURA";
let personagemSelecionada = 1;
let abaixando = false;

let pontos = 0;
let recorde = 0;
let vidas = 3;
const MAX_VIDAS = 3;
let velocidade = 6;
let frameCount = 0;
let fundoX = 0;

let escudoTempo = 0;
let cargasDeathNote = 0;
let flashVermelho = 0;

const CHAO_Y = 375;

const player = {
  x: 95,
  y: CHAO_Y - 64,
  largura: 64,
  altura: 64,
  alturaNormal: 64,
  alturaAbaixada: 38,
  vy: 0,
  gravidade: 0.78,
  forcaPulo: -14.8,
  pulosRestantes: 2
};

let obstaculos = [];
let objetos = [];

// Áreas clicáveis (botões e blocos)
const btnAbrirJogar = { x: 290, y: 275, largura: 220, altura: 58 };
const blocoP1 = { x: 140, y: 145, largura: 220, altura: 235 };
const blocoP2 = { x: 440, y: 145, largura: 220, altura: 235 };
const btnReiniciar = { x: 185, y: 345, largura: 200, altura: 48 };
const btnTrocar = { x: 415, y: 345, largura: 200, altura: 48 };

// ==========================================
// 3. RANK E UTILITÁRIOS
// ==========================================
function calcularRank(pts) {
  if (pts >= 2000) return { titulo: "DONA DO DEATH NOTE", cor: "#e63946" };
  if (pts >= 1000) return { titulo: "GUARDIÃ DA ARMY BOMB", cor: "#e0aaff" };
  if (pts >= 400) return { titulo: "CORREDORA DO PALCO", cor: "#9d4edd" };
  return { titulo: "NOVATA DAS SOMBRAS", cor: "#a899b5" };
}

function dentroDoRetangulo(mx, my, rect) {
  return (
    mx >= rect.x &&
    mx <= rect.x + rect.largura &&
    my >= rect.y &&
    my <= rect.y + rect.altura
  );
}

function iniciarCorrida(numeroPersonagem) {
  personagemSelecionada = numeroPersonagem;
  estadoJogo = "JOGANDO";
  abaixando = false;
  pontos = 0;
  vidas = MAX_VIDAS;
  velocidade = 6;
  frameCount = 0;
  escudoTempo = 0;
  cargasDeathNote = 0;
  flashVermelho = 0;
  obstaculos = [];
  objetos = [];

  player.altura = player.alturaNormal;
  player.y = CHAO_Y - player.altura;
  player.vy = 0;
  player.pulosRestantes = 2;
}

// ==========================================
// 4. CONTROLES (TECLADO E MOUSE)
// ==========================================
window.addEventListener("keydown", (e) => {
  const tecla = e.key.toLowerCase();

  if (estadoJogo === "ABERTURA") {
    if (tecla === "enter" || tecla === " ") {
      estadoJogo = "SELECAO";
    }
    return;
  }

  if (estadoJogo === "SELECAO") {
    if (tecla === "1") iniciarCorrida(1);
    else if (tecla === "2") iniciarCorrida(2);
    return;
  }

  if (estadoJogo === "JOGANDO") {
    if ((tecla === " " || tecla === "w" || e.key === "ArrowUp") && player.pulosRestantes > 0) {
      player.vy = player.forcaPulo;
      player.pulosRestantes--;
    }

    if (tecla === "s" || e.key === "ArrowDown") {
      abaixando = true;
    }

    if (tecla === "e" && cargasDeathNote > 0 && obstaculos.length > 0) {
      cargasDeathNote--;
      obstaculos.shift();
      pontos += 100;
      flashVermelho = 15;
    }
    return;
  }

  if (estadoJogo === "GAMEOVER") {
    if (tecla === "r" || tecla === "enter" || tecla === " ") {
      iniciarCorrida(personagemSelecionada);
    } else if (tecla === "m") {
      estadoJogo = "SELECAO";
    }
  }
});

window.addEventListener("keyup", (e) => {
  const tecla = e.key.toLowerCase();
  if (tecla === "s" || e.key === "ArrowDown") {
    abaixando = false;
  }
});

canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const mouseX = ((e.clientX - rect.left) * canvas.width) / rect.width;
  const mouseY = ((e.clientY - rect.top) * canvas.height) / rect.height;

  if (estadoJogo === "ABERTURA") {
    if (dentroDoRetangulo(mouseX, mouseY, btnAbrirJogar)) {
      estadoJogo = "SELECAO";
    }
    return;
  }

  if (estadoJogo === "SELECAO") {
    if (dentroDoRetangulo(mouseX, mouseY, blocoP1)) {
      iniciarCorrida(1);
    } else if (dentroDoRetangulo(mouseX, mouseY, blocoP2)) {
      iniciarCorrida(2);
    }
    return;
  }

  if (estadoJogo === "GAMEOVER") {
    if (dentroDoRetangulo(mouseX, mouseY, btnReiniciar)) {
      iniciarCorrida(personagemSelecionada);
    } else if (dentroDoRetangulo(mouseX, mouseY, btnTrocar)) {
      estadoJogo = "SELECAO";
    }
  }
});

// ==========================================
// 5. FÍSICA, OBSTÁCULOS E OBJETOS
// ==========================================
function colidiu(a, b) {
  const margem = 8;
  return (
    a.x + margem < b.x + b.largura - margem &&
    a.x + a.largura - margem > b.x + margem &&
    a.y + margem < b.y + b.altura - margem &&
    a.y + a.altura - margem > b.y + margem
  );
}

function sortearObjeto(numPersonagem) {
  const lista = objetosPorPersonagem[numPersonagem];
  return lista[Math.floor(Math.random() * lista.length)];
}

function aplicarObjeto(modelo) {
  pontos += modelo.pontos;
  if (modelo.poder === "ESCUDO") escudoTempo = 360;
  else if (modelo.poder === "DEATH_NOTE") cargasDeathNote++;
  else if (modelo.poder === "VIDA" && vidas < MAX_VIDAS) vidas++;
}

function atualizar() {
  if (estadoJogo !== "JOGANDO") return;

  frameCount++;
  pontos += 0.18;

  // Acelera aos poucos igual ao jogo do dinossauro
  if (frameCount % 450 === 0) {
    velocidade += 0.45;
  }

  fundoX -= velocidade * 0.5;
  if (fundoX <= -canvas.width) fundoX = 0;

  if (escudoTempo > 0) escudoTempo--;
  if (flashVermelho > 0) flashVermelho--;

  // Abaixar (diminui altura igual no jogo do dinossauro!)
  const noChao = player.y >= CHAO_Y - player.altura - 1 && player.vy >= 0;
  const novaAltura = abaixando && noChao ? player.alturaAbaixada : player.alturaNormal;
  if (player.altura !== novaAltura) {
    const dif = novaAltura - player.altura;
    player.altura = novaAltura;
    player.y -= dif;
  }

  // Gravidade e pulo
  player.vy += player.gravidade;
  player.y += player.vy;

  if (player.y >= CHAO_Y - player.altura) {
    player.y = CHAO_Y - player.altura;
    player.vy = 0;
    player.pulosRestantes = 2;
  }

  // Gera obstáculos: 70% no chão (pular) e 30% no ar (abaixar)
  const intervaloObstaculo = Math.max(62, Math.floor(110 - velocidade * 3));
  if (frameCount % intervaloObstaculo === 0) {
    const ehVoador = Math.random() < 0.3 && pontos > 120;
    if (ehVoador) {
      obstaculos.push({
        tipo: "AR",
        x: canvas.width,
        y: CHAO_Y - 130, // Passa por cima se você abaixar!
        largura: 90,
        altura: 90
      });
    } else {
      obstaculos.push({
        tipo: "CHAO",
        x: canvas.width,
        y: CHAO_Y - 90,
        largura: 90,
        altura: 90
      });
    }
  }

  // Gera os 5 objetos específicos da personagem escolhida
  if (frameCount % 155 === 0) {
    const modelo = sortearObjeto(personagemSelecionada);
    const yObjeto = Math.random() < 0.5 ? CHAO_Y - 54 : CHAO_Y - 145;
    objetos.push({
      x: canvas.width,
      y: yObjeto,
      largura: 42,
      altura: 42,
      modelo
    });
  }

  // Move obstáculos e checa colisão
  for (let i = obstaculos.length - 1; i >= 0; i--) {
    const obs = obstaculos[i];
    obs.x -= velocidade;

    if (colidiu(player, obs)) {
      if (escudoTempo > 0) {
        obstaculos.splice(i, 1);
        pontos += 50;
      } else {
        obstaculos.splice(i, 1);
        vidas--;
        if (vidas <= 0) {
          const finalPts = Math.floor(pontos);
          if (finalPts > recorde) recorde = finalPts;
          estadoJogo = "GAMEOVER";
        }
      }
      continue;
    }

    if (obs.x + obs.largura < 0) obstaculos.splice(i, 1);
  }

  // Move objetos e checa coleta
  for (let i = objetos.length - 1; i >= 0; i--) {
    const obj = objetos[i];
    obj.x -= velocidade;

    if (colidiu(player, obj)) {
      aplicarObjeto(obj.modelo);
      objetos.splice(i, 1);
      continue;
    }

    if (obj.x + obj.largura < 0) objetos.splice(i, 1);
  }
}

// ==========================================
// 6. DESENHO DAS TELAS NO CANVAS
// ==========================================
function desenharCenario() {
  if (fundoSprite.carregada) {
    ctx.drawImage(fundoSprite, fundoX, 0, canvas.width, canvas.height);
    ctx.drawImage(fundoSprite, fundoX + canvas.width, 0, canvas.width, canvas.height);
  } else {
    ctx.fillStyle = "#12081d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Lua vermelha pixelada de fundo
    ctx.fillStyle = "#e63946";
    ctx.beginPath();
    ctx.arc(650, 95, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  // Chão estilo plataforma
  ctx.fillStyle = "#240046";
  ctx.fillRect(0, CHAO_Y, canvas.width, canvas.height - CHAO_Y);
  ctx.fillStyle = "#9d4edd";
  ctx.fillRect(0, CHAO_Y, canvas.width, 6);
}

function desenharSpritePersonagem(num, x, y, larg, alt, estaAbaixando) {
  const dados = personagens[num];
  let sprite = null;

  if (estaAbaixando && dados.abaixa.carregada) {
    sprite = dados.abaixa;
  } else {
    const indice = Math.floor(frameCount / 8) % dados.anda.length;
    if (dados.anda[indice].carregada) sprite = dados.anda[indice];
  }

  if (sprite) {
    ctx.drawImage(sprite, x, y, larg, alt);
  } else {
    ctx.fillStyle = dados.corFallback;
    ctx.fillRect(x, y, larg, alt);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, larg, alt);
  }
}

// TELA 1: ABERTURA COM BOTÃO JOGAR
function desenharAbertura() {
  desenharCenario();

  ctx.fillStyle = "rgba(10, 6, 14, 0.78)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";
  ctx.fillStyle = "#9d4edd";
  ctx.font = "28px 'Press Start 2P', monospace";
  ctx.fillText("LARIISA", canvas.width / 2, 135);

  ctx.fillStyle = "#e63946";
  ctx.font = "18px 'Press Start 2P', monospace";
  ctx.fillText("NOTE & LIGHT", canvas.width / 2, 175);

  ctx.fillStyle = "#f3e8ff";
  ctx.font = "10px 'Press Start 2P', monospace";
  ctx.fillText("Pule, abaixe e corra infinitamente!", canvas.width / 2, 225);

  // Botão JOGAR
  ctx.fillStyle = "#780000";
  ctx.fillRect(btnAbrirJogar.x, btnAbrirJogar.y, btnAbrirJogar.largura, btnAbrirJogar.altura);
  ctx.strokeStyle = "#e63946";
  ctx.lineWidth = 4;
  ctx.strokeRect(btnAbrirJogar.x, btnAbrirJogar.y, btnAbrirJogar.largura, btnAbrirJogar.altura);

  ctx.fillStyle = "#ffffff";
  ctx.font = "18px 'Press Start 2P', monospace";
  ctx.fillText("JOGAR", canvas.width / 2, btnAbrirJogar.y + 38);
}

// TELA 2: 2 BLOCOS PARA ESCOLHER A PERSONAGEM
function desenharSelecao() {
  desenharCenario();

  ctx.fillStyle = "rgba(10, 6, 14, 0.85)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";
  ctx.fillStyle = "#f3e8ff";
  ctx.font = "18px 'Press Start 2P', monospace";
  ctx.fillText("ESCOLHA SUA PERSONAGEM", canvas.width / 2, 80);

  ctx.fillStyle = "#a899b5";
  ctx.font = "10px 'Press Start 2P', monospace";
  ctx.fillText("Clique em um dos blocos para começar", canvas.width / 2, 112);

  // Bloco 1
  ctx.fillStyle = "#1b0e29";
  ctx.fillRect(blocoP1.x, blocoP1.y, blocoP1.largura, blocoP1.altura);
  ctx.strokeStyle = "#9d4edd";
  ctx.lineWidth = 5;
  ctx.strokeRect(blocoP1.x, blocoP1.y, blocoP1.largura, blocoP1.altura);

  desenharSpritePersonagem(1, blocoP1.x + 78, blocoP1.y + 32, 64, 64, false);
  ctx.fillStyle = "#f3e8ff";
  ctx.font = "12px 'Press Start 2P', monospace";
  ctx.fillText("PERSONAGEM 1", blocoP1.x + 110, blocoP1.y + 135);
  ctx.fillStyle = "#9d4edd";
  ctx.font = "9px 'Press Start 2P', monospace";
  ctx.fillText("5 OBJETOS DA 1", blocoP1.x + 110, blocoP1.y + 168);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("[CLIQUE OU 1]", blocoP1.x + 110, blocoP1.y + 205);

  // Bloco 2
  ctx.fillStyle = "#1b0e29";
  ctx.fillRect(blocoP2.x, blocoP2.y, blocoP2.largura, blocoP2.altura);
  ctx.strokeStyle = "#e63946";
  ctx.lineWidth = 5;
  ctx.strokeRect(blocoP2.x, blocoP2.y, blocoP2.largura, blocoP2.altura);

  desenharSpritePersonagem(2, blocoP2.x + 78, blocoP2.y + 32, 64, 64, false);
  ctx.fillStyle = "#f3e8ff";
  ctx.font = "12px 'Press Start 2P', monospace";
  ctx.fillText("PERSONAGEM 2", blocoP2.x + 110, blocoP2.y + 135);
  ctx.fillStyle = "#e63946";
  ctx.font = "9px 'Press Start 2P', monospace";
  ctx.fillText("5 OBJETOS DA 2", blocoP2.x + 110, blocoP2.y + 168);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("[CLIQUE OU 2]", blocoP2.x + 110, blocoP2.y + 205);
}

const musicaP1 = new Audio("assets/musica_p1.mp3");
musicaP1.loop = true;   // faz a música repetir enquanto joga
musicaP1.volume = 0.5;  // volume de 0.0 a 1.0

const musicaP2 = new Audio("assets/musica_p2.mp3");
musicaP2.loop = true;
musicaP2.volume = 0.5;

function iniciarJogoComPersonagem(numeroPersonagem) {
  personagemSelecionado = numeroPersonagem;
  estado = "JOGANDO";

  pararMusicas();

  if (personagemSelecionado === 1) {
    musicaP1.play().catch(() => {});
  } else {
    musicaP2.play().catch(() => {});
  }
}

function pararMusicas() {
  musicaP1.pause();
  musicaP1.currentTime = 0;
  musicaP2.pause();
  musicaP2.currentTime = 0;
}

// TELA 3: JOGO INFINITO
function desenharJogando() {
  desenharCenario();

  if (flashVermelho > 0) {
    ctx.fillStyle = "rgba(230, 57, 70, 0.35)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  if (escudoTempo > 0) {
    ctx.strokeStyle = "#e0aaff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(player.x + player.largura / 2, player.y + player.altura / 2, 46, 0, Math.PI * 2);
    ctx.stroke();
  }

  desenharSpritePersonagem(
    personagemSelecionada,
    player.x,
    player.y,
    player.largura,
    player.altura,
    abaixando
  );

  // Obstáculos (chão e ar)
  obstaculos.forEach((obs) => {
    const spriteObs = obs.tipo === "AR" ? obstaculoArSprite : obstaculoChaoSprite;
    if (spriteObs.carregada) {
      ctx.drawImage(spriteObs, obs.x, obs.y, obs.largura, obs.altura);
    } else {
      ctx.fillStyle = obs.tipo === "AR" ? "#ff4d6d" : "#e63946";
      ctx.fillRect(obs.x, obs.y, obs.largura, obs.altura);
      ctx.strokeStyle = "#000";
      ctx.strokeRect(obs.x, obs.y, obs.largura, obs.altura);
    }
  });

  // 5 Objetos específicos da personagem
  objetos.forEach((obj) => {
    if (obj.modelo.img.carregada) {
      ctx.drawImage(obj.modelo.img, obj.x, obj.y, obj.largura, obj.altura);
    } else {
      ctx.fillStyle = obj.modelo.cor;
      ctx.fillRect(obj.x + 6, obj.y + 6, obj.largura - 12, obj.altura - 12);
      ctx.strokeStyle = "#000";
      ctx.strokeRect(obj.x + 6, obj.y + 6, obj.largura - 12, obj.altura - 12);
    }
  });

  // HUD
  ctx.textAlign = "left";
  ctx.font = "14px 'Press Start 2P', monospace";
  ctx.fillStyle = "#f3e8ff";
  ctx.fillText(`PTS: ${Math.floor(pontos)}`, 20, 35);

  ctx.fillStyle = "#e63946";
  ctx.fillText(`VIDAS: ${"♥".repeat(vidas)}`, 20, 62);

  ctx.textAlign = "right";
  ctx.fillStyle = personagemSelecionada === 1 ? "#9d4edd" : "#e63946";
  ctx.font = "11px 'Press Start 2P', monospace";
  ctx.fillText(`PERSONAGEM ${personagemSelecionada}`, canvas.width - 20, 32);

  if (escudoTempo > 0) {
    ctx.fillStyle = "#e0aaff";
    ctx.fillText(`ESCUDO: ${(escudoTempo / 60).toFixed(1)}s`, canvas.width - 20, 56);
  }
  if (cargasDeathNote > 0) {
    ctx.fillStyle = "#e63946";
    ctx.fillText(`DEATH NOTE [E]: ${cargasDeathNote}x`, canvas.width - 20, 80);
  }
}

// TELA 4: GAME OVER
function desenharGameOver() {
  desenharJogando();

  ctx.fillStyle = "rgba(10, 6, 14, 0.88)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const finalPts = Math.floor(pontos);
  const rank = calcularRank(finalPts);

  ctx.textAlign = "center";
  ctx.fillStyle = "#e63946";
  ctx.font = "30px 'Press Start 2P', monospace";
  ctx.fillText("GAME OVER", canvas.width / 2, 115);

  ctx.fillStyle = "#a899b5";
  ctx.font = "10px 'Press Start 2P', monospace";
  ctx.fillText("RANK:", canvas.width / 2, 158);

  ctx.fillStyle = rank.cor;
  ctx.font = "15px 'Press Start 2P', monospace";
  ctx.fillText(rank.titulo, canvas.width / 2, 188);

  ctx.fillStyle = "#f3e8ff";
  ctx.font = "14px 'Press Start 2P', monospace";
  ctx.fillText(`PONTUAÇÃO: ${finalPts}`, canvas.width / 2, 240);

  ctx.fillStyle = "#9d4edd";
  ctx.fillText(`RECORDE: ${recorde}`, canvas.width / 2, 275);

  // Botão Jogar de Novo
  ctx.fillStyle = "#780000";
  ctx.fillRect(btnReiniciar.x, btnReiniciar.y, btnReiniciar.largura, btnReiniciar.altura);
  ctx.strokeStyle = "#e63946";
  ctx.lineWidth = 3;
  ctx.strokeRect(btnReiniciar.x, btnReiniciar.y, btnReiniciar.largura, btnReiniciar.altura);
  ctx.fillStyle = "#ffffff";
  ctx.font = "10px 'Press Start 2P', monospace";
  ctx.fillText("JOGAR DE NOVO", btnReiniciar.x + 100, btnReiniciar.y + 30);

  // Botão Trocar Personagem
  ctx.fillStyle = "#240046";
  ctx.fillRect(btnTrocar.x, btnTrocar.y, btnTrocar.largura, btnTrocar.altura);
  ctx.strokeStyle = "#9d4edd";
  ctx.lineWidth = 3;
  ctx.strokeRect(btnTrocar.x, btnTrocar.y, btnTrocar.largura, btnTrocar.altura);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("TROCAR BLOCO", btnTrocar.x + 100, btnTrocar.y + 30);
}

// ==========================================
// 7. LOOP PRINCIPAL
// ==========================================
function loopPrincipal() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (estadoJogo === "ABERTURA") desenharAbertura();
  else if (estadoJogo === "SELECAO") desenharSelecao();
  else if (estadoJogo === "JOGANDO") {
    atualizar();
    desenharJogando();
  } else if (estadoJogo === "GAMEOVER") desenharGameOver();

  requestAnimationFrame(loopPrincipal);
}

loopPrincipal();