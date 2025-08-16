import React, { useState, useEffect } from "react";
import "./game.css";

// Imágenes
import characterImg from "./character.png";
import knifeImg from "./knife.png";
import poisonImg from "./poison.png";
import lockpickImg from "./lockpick.png";
import maskImg from "./mask.png";
import potionImg from "./potion.png";

const Game = () => {
  const [personaje, setPersonaje] = useState({
    hp: 100,
    maxHp: 100,
    sigilo: 10,
    fuerza: 10,
    inteligencia: 10,
    destreza: 10,
    sospecha: 0,
    nivel: 1,
    exp: 0,
    expSiguiente: 100,
    puntosStats: 0,
    inventario: ["Cuchillo", "Veneno"],
    efectosTemporales: {},
    oro: 50,
    enMision: false
  });

  const [resultadoMision, setResultadoMision] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [registroEventos, setRegistroEventos] = useState([]);
  const [estadoJuego, setEstadoJuego] = useState("jugando"); // jugando, ganado, perdido

  // Regeneración pasiva +1 HP cada 3 segundos si no está en misión
  useEffect(() => {
    const regenInterval = setInterval(() => {
      setPersonaje(prev => {
        if (!prev.enMision && prev.hp < prev.maxHp) {
          return {...prev, hp: Math.min(prev.hp + 1, prev.maxHp)};
        }
        return prev;
      });
    }, 3000);
    return () => clearInterval(regenInterval);
  }, []);

  // Cooldown y reducción de sospecha
  useEffect(() => {
    const interval = setInterval(() => {
      setCooldown(prev => (prev > 0 ? prev - 1 : 0));
      setPersonaje(prev => ({
        ...prev,
        sospecha: Math.max(prev.sospecha - 1, 0)
      }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const agregarLog = (msg) => {
    setRegistroEventos(prev => [msg, ...prev.slice(0, 4)]);
  };

  const revisarEstadoJuego = (nuevoPersonaje) => {
    if(nuevoPersonaje.hp <= 0 || nuevoPersonaje.sospecha >= 100) setEstadoJuego("perdido");
    if(nuevoPersonaje.nivel >= 10 && nuevoPersonaje.oro >= 200) setEstadoJuego("ganado");
  };

  const ganarExp = (exp) => {
    let nuevaExp = personaje.exp + exp;
    let nuevoNivel = personaje.nivel;
    let nuevaExpSiguiente = personaje.expSiguiente;

    while(nuevaExp >= nuevaExpSiguiente){
      nuevaExp -= nuevaExpSiguiente;
      nuevoNivel++;
      nuevaExpSiguiente = Math.floor(nuevaExpSiguiente * 1.3);
      setPersonaje(prev => ({...prev, puntosStats: prev.puntosStats + 3}));
      agregarLog(`¡Subiste al nivel ${nuevoNivel}!`);
    }

    const nuevoPersonaje = {...personaje, exp: nuevaExp, nivel: nuevoNivel, expSiguiente: nuevaExpSiguiente};
    setPersonaje(nuevoPersonaje);
    revisarEstadoJuego(nuevoPersonaje);
  };

  const gastarPuntoStat = (stat) => {
    if(personaje.puntosStats > 0 && personaje[stat] < 30){
      const nuevoPersonaje = {...personaje, [stat]: personaje[stat]+1, puntosStats: personaje.puntosStats-1};
      setPersonaje(nuevoPersonaje);
    }
  };

  const usarItem = (item) => {
    const nuevoInventario = personaje.inventario.filter(i => i !== item);
    let nuevoPersonaje = {...personaje, inventario: nuevoInventario};

    if(item === "Veneno"){
      agregarLog("Veneno usado: +50% éxito próxima misión");
      nuevoPersonaje.efectosTemporales = {...nuevoPersonaje.efectosTemporales, veneno: 1};
    } else if(item === "Máscara"){
      agregarLog("Máscara equipada: +5 Sigilo por 2 misiones");
      nuevoPersonaje.sigilo = Math.min(nuevoPersonaje.sigilo + 5, 30);
      nuevoPersonaje.efectosTemporales = {...nuevoPersonaje.efectosTemporales, mascara: 2};
    } else if(item === "Ganzúa"){
      agregarLog("Ganzúa usada: robar sin aumentar sospecha 1 misión");
      nuevoPersonaje.efectosTemporales = {...nuevoPersonaje.efectosTemporales, ganzua: 1};
    } else if(item === "Poción"){
      nuevoPersonaje.hp = Math.min(nuevoPersonaje.hp + 40, nuevoPersonaje.maxHp);
      agregarLog("Usaste una poción y recuperaste 40 HP");
    }

    setPersonaje(nuevoPersonaje);
  };

  const comprarPocion = () => {
    if(personaje.oro >= 20){
      setPersonaje(prev => ({...prev, oro: prev.oro-20, inventario: [...prev.inventario, "Poción"]}));
      agregarLog("Compraste una poción por 20 de oro");
    } else {
      agregarLog("No tienes suficiente oro para comprar una poción");
    }
  };

  const realizarMision = (tipo) => {
    if(cooldown > 0 || estadoJuego !== "jugando") return;

    let tiempoMision, baseExito, oroGanado;
    if(tipo === "Rápida"){tiempoMision=5000;baseExito=0.6;oroGanado=10;}
    if(tipo === "Planificada"){tiempoMision=10000;baseExito=0.8;oroGanado=20;}
    if(tipo === "Riesgo Alto"){tiempoMision=20000;baseExito=0.5;oroGanado=30;}
    if(tipo === "Golpe Maestro"){tiempoMision=40000;baseExito=0.3;oroGanado=50;}

    setCooldown(Math.ceil(tiempoMision/1000));
    setPersonaje(prev => ({...prev, enMision: true}));
    setResultadoMision(`Comenzando misión: ${tipo}...`);
    agregarLog(`Misión iniciada: ${tipo}`);

    setTimeout(() => {
      let chanceExito = baseExito;
      chanceExito += personaje.sigilo*0.02 + personaje.destreza*0.01 - personaje.sospecha*0.03;
      if(personaje.efectosTemporales.veneno) chanceExito += 0.5;

      const exito = Math.random() < chanceExito;
      let nuevoPersonaje = {...personaje, enMision:false};

      if(exito){
        ganarExp(tipo==="Rápida"?20:tipo==="Planificada"?50:tipo==="Riesgo Alto"?70:100);
        nuevoPersonaje.oro += oroGanado;
        agregarLog(`¡Misión ${tipo} exitosa! Ganaste ${oroGanado} monedas`);

        if(tipo==="Golpe Maestro"){
          const items = ["Máscara","Veneno","Ganzúa"];
          const recompensa = items[Math.floor(Math.random()*items.length)];
          nuevoPersonaje.inventario.push(recompensa);
          agregarLog(`Recompensa obtenida: ${recompensa}`);
        }

        nuevoPersonaje.sospecha = Math.max(nuevoPersonaje.sospecha-5,0);
      } else {
        const hpPerdida = tipo==="Rápida"?10:tipo==="Planificada"?20:tipo==="Riesgo Alto"?35:50;
        nuevoPersonaje.hp = Math.max(nuevoPersonaje.hp - hpPerdida,0);
        nuevoPersonaje.sospecha += 15;
        agregarLog(`Misión ${tipo} fallida! Perdiste ${hpPerdida} HP`);
      }

      // Reducir duración de efectos temporales
      const temp = {...nuevoPersonaje.efectosTemporales};
      Object.keys(temp).forEach(key=>{
        temp[key]-=1;
        if(temp[key]<=0){
          if(key==="mascara") nuevoPersonaje.sigilo = Math.max(nuevoPersonaje.sigilo-5,0);
          delete temp[key];
        }
      });
      nuevoPersonaje.efectosTemporales = temp;

      setPersonaje(nuevoPersonaje);
      revisarEstadoJuego(nuevoPersonaje);
      setResultadoMision(exito ? "¡Misión exitosa!" : "Misión fallida");
    }, tiempoMision);
  };

  const getItemImage = (item) => {
    switch(item){
      case "Cuchillo": return knifeImg;
      case "Veneno": return poisonImg;
      case "Máscara": return maskImg;
      case "Ganzúa": return lockpickImg;
      case "Poción": return potionImg;
      default: return "";
    }
  };

  if(estadoJuego==="ganado"){
    return <div className="game-container"><h1>¡Victoria! Te convertiste en el asesino legendario.</h1></div>;
  }
  if(estadoJuego==="perdido"){
    return <div className="game-container"><h1>¡Derrota! La policía te atrapó o tu HP llegó a 0.</h1></div>;
  }

  return (
    <div className="game-container">
      <div className="left-panel">
        <img src={characterImg} alt="Personaje" className="character-image"/>
        <h2>Estadísticas</h2>
        <p>Nivel: {personaje.nivel}</p>
        <p>HP: {personaje.hp} / {personaje.maxHp}</p>
        <p>Sigilo: {personaje.sigilo} <button onClick={()=>gastarPuntoStat("sigilo")}>+</button></p>
        <p>Fuerza: {personaje.fuerza} <button onClick={()=>gastarPuntoStat("fuerza")}>+</button></p>
        <p>Inteligencia: {personaje.inteligencia} <button onClick={()=>gastarPuntoStat("inteligencia")}>+</button></p>
        <p>Destreza: {personaje.destreza} <button onClick={()=>gastarPuntoStat("destreza")}>+</button></p>
        <p>Sospecha: {personaje.sospecha}</p>
        <p>Oro: {personaje.oro}</p>
        <p>Puntos de Stats: {personaje.puntosStats}</p>

        <h2>Misiones</h2>
        <button onClick={()=>realizarMision("Rápida")} disabled={cooldown>0}>Rápida {cooldown>0?`(${cooldown}s)`:""}</button>
        <button onClick={()=>realizarMision("Planificada")} disabled={cooldown>0}>Planificada {cooldown>0?`(${cooldown}s)`:""}</button>
        <button onClick={()=>realizarMision("Riesgo Alto")} disabled={cooldown>0}>Riesgo Alto {cooldown>0?`(${cooldown}s)`:""}</button>
        <button onClick={()=>realizarMision("Golpe Maestro")} disabled={cooldown>0}>Golpe Maestro {cooldown>0?`(${cooldown}s)`:""}</button>
        <button onClick={comprarPocion}>Comprar Poción (20 Oro)</button>
        <p>{resultadoMision}</p>
      </div>

      <div className="right-panel">
        <h2>Inventario</h2>
        <div className="inventory-grid">
          {personaje.inventario.map((item,index)=>(
            <div key={index} className="inventory-slot" onClick={()=>usarItem(item)}>
              <img src={getItemImage(item)} alt={item}/>
              <p>{item}</p>
            </div>
          ))}
        </div>

        <div className="reglas">
          <h3>Reglas e ideas del juego</h3>
          <ul>
            <li>Ganas subiendo de nivel y acumulando oro.</li>
            <li>Perdes si tu HP llega a 0 o tu sospecha alcanza 100.</li>
            <li>Elige misiones según tu riesgo y estrategia.</li>
            <li>Usa items y gestiona tu inventario para sobrevivir.</li>
            <li>Algunas misiones pueden dar items aleatorios.</li>
            <li>La vida se regenera lentamente si no estás en misión.</li>
          </ul>
        </div>

        <div className="registro">
          <h3>Registro de eventos</h3>
          {registroEventos.map((log,index)=><p key={index}>{log}</p>)}
        </div>
      </div>
    </div>
  );
};

export default Game;
