import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Trophy, Zap } from 'lucide-react';

enum Direction {
  Up,
  Right,
  Down,
  Left,
}

enum GameStatus {
  Played,
  Paused,
  Lost,
}

interface Position {
  x: number;
  y: number;
}

type Difficulty = 'easy' | 'medium' | 'hard';

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const DIFFICULTY_SPEEDS = {
  easy: 150,
  medium: 100,
  hard: 60,
};

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [snake, setSnake] = useState<Position[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Position>({ x: 15, y: 15 });
  const [direction, setDirection] = useState<Direction>(Direction.Right);
  const [nextDirection, setNextDirection] = useState<Direction>(Direction.Right);
  const [gameStatus, setGameStatus] = useState<GameStatus>(GameStatus.Played);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('snakeHighScore');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (gameStatus === GameStatus.Lost) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (direction !== Direction.Down) setNextDirection(Direction.Up);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (direction !== Direction.Up) setNextDirection(Direction.Down);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (direction !== Direction.Right) setNextDirection(Direction.Left);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (direction !== Direction.Left) setNextDirection(Direction.Right);
          break;
        case ' ':
          e.preventDefault();
          togglePause();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [direction, gameStatus]);

  useEffect(() => {
    if (gameStatus !== GameStatus.Played) return;

    const moveSnake = () => {
      setDirection(nextDirection);

      const newSnake = [...snake];
      const head = { ...newSnake[0] };

      switch (nextDirection) {
        case Direction.Up:
          head.y = (head.y - 1 + GRID_SIZE) % GRID_SIZE;
          break;
        case Direction.Down:
          head.y = (head.y + 1) % GRID_SIZE;
          break;
        case Direction.Left:
          head.x = (head.x - 1 + GRID_SIZE) % GRID_SIZE;
          break;
        case Direction.Right:
          head.x = (head.x + 1) % GRID_SIZE;
          break;
      }

      if (newSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
        setGameStatus(GameStatus.Lost);
        if (score > highScore) {
          setHighScore(score);
          localStorage.setItem('snakeHighScore', score.toString());
        }
        return;
      }

      newSnake.unshift(head);

      if (head.x === food.x && head.y === food.y) {
        setScore(prevScore => prevScore + 1);
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }

      setSnake(newSnake);
    };

    const gameLoop = setInterval(moveSnake, DIFFICULTY_SPEEDS[difficulty]);
    return () => clearInterval(gameLoop);
  }, [snake, nextDirection, food, gameStatus, difficulty, score, highScore]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid lines
    ctx.strokeStyle = '#16213e';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL_SIZE, 0);
      ctx.lineTo(i * CELL_SIZE, canvas.height);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i * CELL_SIZE);
      ctx.lineTo(canvas.width, i * CELL_SIZE);
      ctx.stroke();
    }

    // Draw snake body with gradient
    snake.forEach((segment, index) => {
      const isHead = index === 0;

      if (isHead) {
        // Draw head with different color and eyes
        const gradient = ctx.createRadialGradient(
          segment.x * CELL_SIZE + CELL_SIZE / 2,
          segment.y * CELL_SIZE + CELL_SIZE / 2,
          0,
          segment.x * CELL_SIZE + CELL_SIZE / 2,
          segment.y * CELL_SIZE + CELL_SIZE / 2,
          CELL_SIZE
        );
        gradient.addColorStop(0, '#10b981');
        gradient.addColorStop(1, '#059669');
        ctx.fillStyle = gradient;
        ctx.fillRect(segment.x * CELL_SIZE + 1, segment.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);

        // Draw eyes
        ctx.fillStyle = '#ffffff';
        const eyeSize = 3;
        const eyeOffset = CELL_SIZE / 3;

        if (direction === Direction.Right || direction === Direction.Left) {
          ctx.fillRect(segment.x * CELL_SIZE + eyeOffset, segment.y * CELL_SIZE + 4, eyeSize, eyeSize);
          ctx.fillRect(segment.x * CELL_SIZE + eyeOffset, segment.y * CELL_SIZE + CELL_SIZE - 7, eyeSize, eyeSize);
        } else {
          ctx.fillRect(segment.x * CELL_SIZE + 4, segment.y * CELL_SIZE + eyeOffset, eyeSize, eyeSize);
          ctx.fillRect(segment.x * CELL_SIZE + CELL_SIZE - 7, segment.y * CELL_SIZE + eyeOffset, eyeSize, eyeSize);
        }
      } else {
        // Draw body with opacity gradient
        const opacity = 1 - (index / snake.length) * 0.3;
        ctx.fillStyle = `rgba(52, 211, 153, ${opacity})`;
        ctx.fillRect(segment.x * CELL_SIZE + 1, segment.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
      }
    });

    // Draw food with pulsing effect
    const gradient = ctx.createRadialGradient(
      food.x * CELL_SIZE + CELL_SIZE / 2,
      food.y * CELL_SIZE + CELL_SIZE / 2,
      0,
      food.x * CELL_SIZE + CELL_SIZE / 2,
      food.y * CELL_SIZE + CELL_SIZE / 2,
      CELL_SIZE
    );
    gradient.addColorStop(0, '#ef4444');
    gradient.addColorStop(1, '#dc2626');
    ctx.fillStyle = gradient;

    const foodPadding = 2;
    ctx.beginPath();
    ctx.arc(
      food.x * CELL_SIZE + CELL_SIZE / 2,
      food.y * CELL_SIZE + CELL_SIZE / 2,
      CELL_SIZE / 2 - foodPadding,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }, [snake, food, direction]);

  const generateFood = (snake: Position[]): Position => {
    let newFood;
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
    } while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
    return newFood;
  };

  const togglePause = () => {
    setGameStatus(prevStatus =>
      prevStatus === GameStatus.Played ? GameStatus.Paused : GameStatus.Played
    );
  };

  const restartGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setFood(generateFood([{ x: 10, y: 10 }]));
    setDirection(Direction.Right);
    setNextDirection(Direction.Right);
    setGameStatus(GameStatus.Played);
    setScore(0);
  };

  const changeDifficulty = (newDifficulty: Difficulty) => {
    setDifficulty(newDifficulty);
    restartGame();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex flex-col items-center justify-center p-4">
      <div className="text-center mb-6">
        <h1 className="text-5xl font-bold mb-2 bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
          🐍 Snake Game
        </h1>
        <p className="text-gray-400 text-sm">Eat, grow, and don't bite yourself!</p>
      </div>

      <div className="bg-slate-800 p-6 rounded-2xl shadow-2xl border border-slate-700">
        {/* Stats Bar */}
        <div className="flex justify-between items-center mb-4 gap-8">
          <div className="flex items-center gap-2 bg-slate-700 px-4 py-2 rounded-lg">
            <Trophy className="text-yellow-400" size={20} />
            <div>
              <p className="text-xs text-gray-400">High Score</p>
              <p className="text-xl font-bold text-yellow-400">{highScore}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-700 px-4 py-2 rounded-lg">
            <Zap className="text-emerald-400" size={20} />
            <div>
              <p className="text-xs text-gray-400">Score</p>
              <p className="text-xl font-bold text-emerald-400">{score}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-700 px-4 py-2 rounded-lg">
            <div>
              <p className="text-xs text-gray-400">Length</p>
              <p className="text-xl font-bold text-cyan-400">{snake.length}</p>
            </div>
          </div>
        </div>

        {/* Game Canvas */}
        <div className="relative">
          <canvas
            ref={canvasRef}
            width={GRID_SIZE * CELL_SIZE}
            height={GRID_SIZE * CELL_SIZE}
            className="border-4 border-slate-600 rounded-lg shadow-lg"
          />

          {/* Game Over Overlay */}
          {gameStatus === GameStatus.Lost && (
            <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center rounded-lg">
              <div className="text-center p-8">
                <h2 className="text-4xl font-bold text-red-400 mb-4">Game Over!</h2>
                <p className="text-2xl text-white mb-2">Final Score: {score}</p>
                {score === highScore && score > 0 && (
                  <p className="text-yellow-400 text-lg mb-4 animate-pulse">🏆 New High Score! 🏆</p>
                )}
                <p className="text-gray-400 mb-6">Length: {snake.length}</p>
                <button
                  onClick={restartGame}
                  className="bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white px-8 py-3 rounded-lg font-semibold text-lg transition-all transform hover:scale-105"
                >
                  Play Again
                </button>
              </div>
            </div>
          )}

          {/* Paused Overlay */}
          {gameStatus === GameStatus.Paused && (
            <div className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center rounded-lg">
              <div className="text-center">
                <Pause className="text-white mx-auto mb-4" size={64} />
                <h2 className="text-3xl font-bold text-white">Paused</h2>
                <p className="text-gray-300 mt-2">Press Space or click to continue</p>
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="mt-4 flex justify-between items-center gap-4">
          <div className="flex gap-2">
            <button
              onClick={togglePause}
              disabled={gameStatus === GameStatus.Lost}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
            >
              {gameStatus === GameStatus.Played ? <Pause size={20} /> : <Play size={20} />}
              {gameStatus === GameStatus.Played ? 'Pause' : 'Play'}
            </button>
            <button
              onClick={restartGame}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
            >
              <RotateCcw size={20} />
              Restart
            </button>
          </div>

          {/* Difficulty Selector */}
          <div className="flex gap-2">
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((diff) => (
              <button
                key={diff}
                onClick={() => changeDifficulty(diff)}
                className={`px-3 py-2 rounded-lg font-semibold text-sm transition-all ${
                  difficulty === diff
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
                }`}
              >
                {diff.charAt(0).toUpperCase() + diff.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-4 p-4 bg-slate-700 rounded-lg">
          <h3 className="text-sm font-semibold text-white mb-2">Controls:</h3>
          <div className="grid grid-cols-2 gap-2 text-xs text-gray-300">
            <div>⬆️ ⬇️ ⬅️ ➡️ Arrow Keys</div>
            <div>W A S D - Move</div>
            <div>Space - Pause/Resume</div>
            <div>Don't hit yourself!</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;