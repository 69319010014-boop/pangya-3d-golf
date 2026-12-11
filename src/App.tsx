import { GameScene } from './components/scene/GameScene';
import { PangyaHud } from './components/hud/PangyaHud';

export function App() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-sky-300">
      <GameScene />
      <PangyaHud />
    </main>
  );
}

export default App;
