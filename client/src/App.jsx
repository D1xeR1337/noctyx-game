import { useEffect, useState } from "react";
import { Skull, Users, DoorOpen, Copy, Play, ArrowLeft, Wifi, WifiOff } from "lucide-react";
import { socket } from "./socket";
import GameScene from "./GameScene";

export default function App() {
  const [name, setName] = useState("Игрок");
  const [code, setCode] = useState("");
  const [room, setRoom] = useState(null);
  const [screen, setScreen] = useState("home");
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(socket.connected);

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onUpdated = (nextRoom) => setRoom(nextRoom);
    const onStart = () => setScreen("game");
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("room:updated", onUpdated);
    socket.on("game:start", onStart);
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("room:updated", onUpdated);
      socket.off("game:start", onStart);
    };
  }, []);

  const createRoom = () => {
    setError("");
    socket.emit("room:create", { playerName: name }, (result) => {
      if (!result?.ok) return setError(result?.error || "Не удалось создать комнату.");
      setRoom(result.room);
      setScreen("lobby");
    });
  };

  const joinRoom = () => {
    setError("");
    socket.emit("room:join", { code, playerName: name }, (result) => {
      if (!result?.ok) return setError(result?.error || "Не удалось подключиться.");
      setRoom(result.room);
      setScreen("lobby");
    });
  };

  const startGame = () => {
    setError("");
    socket.emit("room:start", (result) => {
      if (!result?.ok) setError(result?.error || "Не удалось начать игру.");
    });
  };

  const leaveRoom = () => {
    socket.emit("room:leave");
    setRoom(null);
    setScreen("home");
    setError("");
  };

  if (screen === "game") {
    return <GameScene room={room} onLeave={leaveRoom} />;
  }

  return (
    <main className="app-shell">
      <div className="grain" />
      <header className="topbar">
        <div className="brand"><Skull size={22} /> NOCTYX</div>
        <div className={`connection ${connected ? "online" : "offline"}`}>
          {connected ? <Wifi size={15}/> : <WifiOff size={15}/>}
          {connected ? "СЕРВЕР ПОДКЛЮЧЁН" : "НЕТ СОЕДИНЕНИЯ"}
        </div>
      </header>

      <section className="hero">
        <div className="eyebrow">CO-OP SURVIVAL HORROR · 2–6 PLAYERS</div>
        <h1>{screen === "lobby" ? "КОМНАТА" : "НЕ ОГЛЯДЫВАЙСЯ"}</h1>
        <p className="subtitle">
          {screen === "lobby"
            ? "Соберите команду. Здесь никто не должен оставаться один."
            : "Они услышали вас. Теперь найдите выход."}
        </p>

        {screen === "home" ? (
          <div className="panel home-panel">
            <label>ВАШЕ ИМЯ</label>
            <input value={name} maxLength={18} onChange={(e) => setName(e.target.value)} />
            <button className="primary" onClick={createRoom}><Users size={18}/> СОЗДАТЬ КОМНАТУ</button>
            <div className="or"><span /> ИЛИ ПОДКЛЮЧИТЬСЯ <span /></div>
            <div className="join-row">
              <input placeholder="КОД КОМНАТЫ" value={code} maxLength={6}
                onChange={(e) => setCode(e.target.value.toUpperCase())} />
              <button className="secondary" onClick={joinRoom}><DoorOpen size={18}/> ВОЙТИ</button>
            </div>
            {error && <p className="error">{error}</p>}
            <p className="hint">Для тестирования откройте игру в двух вкладках браузера.</p>
          </div>
        ) : (
          <div className="panel lobby-panel">
            <div className="room-code-label">КОД ДЛЯ ДРУЗЕЙ</div>
            <div className="room-code">
              {room?.code}
              <button title="Скопировать код" onClick={() => navigator.clipboard?.writeText(room?.code || "")}><Copy size={17}/></button>
            </div>
            <div className="players-heading"><span>ИГРОКИ</span><span>{room?.players?.length || 0}/6</span></div>
            <div className="players-list">
              {(room?.players || []).map((player, index) => (
                <div className="player" key={player.id}>
                  <div className="player-avatar">{String(index + 1).padStart(2, "0")}</div>
                  <span>{player.name}</span>
                  {player.isHost && <small>СОЗДАТЕЛЬ</small>}
                </div>
              ))}
            </div>
            <p className="hint">Ожидаем команду. Для начала нужно минимум 2 игрока.</p>
            {room?.hostId === socket.id && (
              <button className="primary" onClick={startGame}><Play size={18}/> НАЧАТЬ ИГРУ</button>
            )}
            <button className="text-button" onClick={leaveRoom}><ArrowLeft size={16}/> ПОКИНУТЬ КОМНАТУ</button>
            {error && <p className="error">{error}</p>}
          </div>
        )}
      </section>
      <footer>NOCTYX: THE UNKNOWN <span>·</span> PROTOTYPE 0.1</footer>
    </main>
  );
}
