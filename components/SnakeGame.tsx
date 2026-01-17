'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

type Direction = 'up' | 'down' | 'left' | 'right'
type Position = { x: number; y: number }

const GRID_SIZE = 20
const CELL_SIZE = 20
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE
const INITIAL_SNAKE: Position[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
]
const GAME_SPEED = 150

export default function SnakeGame() {
  const [snake, setSnake] = useState<Position[]>(INITIAL_SNAKE)
  const [food, setFood] = useState<Position>({ x: 15, y: 15 })
  const [direction, setDirection] = useState<Direction>('up')
  const [nextDirection, setNextDirection] = useState<Direction>('up')
  const [score, setScore] = useState(0)
  const [gameOver, setGameOver] = useState(false)
  const [gameStarted, setGameStarted] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameLoopRef = useRef<number | null>(null)

  // Initialize game
  const initGame = useCallback(() => {
    setSnake(INITIAL_SNAKE)
    setDirection('up')
    setNextDirection('up')
    setScore(0)
    setGameOver(false)
    setGameStarted(true)
    generateFood(INITIAL_SNAKE)
  }, [])

  // Generate food at random position
  const generateFood = useCallback((currentSnake: Position[]) => {
    let newFood: Position
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      }
    } while (
      currentSnake.some(
        (segment) => segment.x === newFood.x && segment.y === newFood.y
      )
    )
    setFood(newFood)
  }, [])

  // Check collision
  const checkCollision = useCallback(
    (head: Position, body: Position[]): boolean => {
      // Wall collision
      if (
        head.x < 0 ||
        head.x >= GRID_SIZE ||
        head.y < 0 ||
        head.y >= GRID_SIZE
      ) {
        return true
      }

      // Self collision
      return body.some(
        (segment) => segment.x === head.x && segment.y === head.y
      )
    },
    []
  )

  // Update game state
  const updateGame = useCallback(() => {
    setSnake((currentSnake) => {
      if (gameOver || !gameStarted) return currentSnake

      setDirection((currentDirection) => {
        const newDirection = nextDirection
        return newDirection
      })

      const newSnake = [...currentSnake]
      const head = { ...newSnake[0] }

      // Move head based on direction
      switch (nextDirection) {
        case 'up':
          head.y -= 1
          break
        case 'down':
          head.y += 1
          break
        case 'left':
          head.x -= 1
          break
        case 'right':
          head.x += 1
          break
      }

      // Check collision
      if (checkCollision(head, newSnake)) {
        setGameOver(true)
        setGameStarted(false)
        return currentSnake
      }

      newSnake.unshift(head)

      // Check if food is eaten
      if (head.x === food.x && head.y === food.y) {
        setScore((prev) => prev + 10)
        generateFood(newSnake)
      } else {
        newSnake.pop()
      }

      return newSnake
    })
  }, [gameOver, gameStarted, nextDirection, food, checkCollision, generateFood])

  // Draw game on canvas
  const drawGame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Clear canvas
    ctx.fillStyle = '#f0f0f0'
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

    // Draw grid
    ctx.strokeStyle = '#e0e0e0'
    ctx.lineWidth = 1
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath()
      ctx.moveTo(i * CELL_SIZE, 0)
      ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, i * CELL_SIZE)
      ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE)
      ctx.stroke()
    }

    // Draw food
    ctx.fillStyle = '#ff4444'
    ctx.fillRect(
      food.x * CELL_SIZE + 1,
      food.y * CELL_SIZE + 1,
      CELL_SIZE - 2,
      CELL_SIZE - 2
    )

    // Draw snake
    snake.forEach((segment, index) => {
      if (index === 0) {
        // Head
        ctx.fillStyle = '#2d5016'
      } else {
        // Body
        ctx.fillStyle = '#4a7c2a'
      }
      ctx.fillRect(
        segment.x * CELL_SIZE + 1,
        segment.y * CELL_SIZE + 1,
        CELL_SIZE - 2,
        CELL_SIZE - 2
      )
    })
  }, [snake, food])

  // Handle keyboard input
  const handleKeyPress = useCallback(
    (e: KeyboardEvent) => {
      if (!gameStarted && e.key !== 'ArrowUp' && e.key !== 'ArrowDown' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') {
        return
      }

      const keyMap: Record<string, Direction> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      }

      const newDirection = keyMap[e.key]
      if (!newDirection) return

      // Prevent 180-degree turns
      const oppositeDirections: Record<Direction, Direction> = {
        up: 'down',
        down: 'up',
        left: 'right',
        right: 'left',
      }

      if (newDirection !== oppositeDirections[direction]) {
        setNextDirection(newDirection)
        if (!gameStarted) {
          setGameStarted(true)
        }
      }
    },
    [direction, gameStarted]
  )

  // Game loop
  useEffect(() => {
    if (gameStarted && !gameOver) {
      gameLoopRef.current = window.setInterval(() => {
        updateGame()
      }, GAME_SPEED)
    }

    return () => {
      if (gameLoopRef.current !== null) {
        window.clearInterval(gameLoopRef.current)
      }
    }
  }, [gameStarted, gameOver, updateGame])

  // Draw on canvas
  useEffect(() => {
    drawGame()
  }, [drawGame])

  // Keyboard event listener
  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress)
    return () => {
      window.removeEventListener('keydown', handleKeyPress)
    }
  }, [handleKeyPress])

  const restartGame = () => {
    if (gameLoopRef.current) {
      clearInterval(gameLoopRef.current)
    }
    initGame()
  }

  return (
    <div id="game-container">
      <h1 style={{ fontSize: '32px', color: '#333', marginBottom: '10px' }}>
        Snake Game
      </h1>
      <div className="score">Score: {score}</div>
      <div className="game-wrapper">
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
        />
        {gameOver && (
          <div className="game-over">
            <h2>Game Over!</h2>
            <p>Final Score: {score}</p>
            <button onClick={restartGame}>Restart</button>
          </div>
        )}
        {!gameStarted && !gameOver && (
          <div className="game-over">
            <h2>Snake Game</h2>
            <p>Use arrow keys to play</p>
            <button onClick={initGame}>Start Game</button>
          </div>
        )}
      </div>
      <div className="instructions">
        Use arrow keys (↑ ↓ ← →) to control the snake
      </div>
    </div>
  )
}
