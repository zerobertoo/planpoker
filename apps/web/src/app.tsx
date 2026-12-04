import { MotionConfig } from 'motion/react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { HomeRoute } from './routes/home-route.tsx'
import { NotFoundRoute } from './routes/not-found-route.tsx'
import { RoomRoute } from './routes/room-route.tsx'

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/r/:roomId" element={<RoomRoute />} />
          <Route path="*" element={<NotFoundRoute />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  )
}
