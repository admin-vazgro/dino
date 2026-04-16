import { router } from "@/server/trpc"
import { authRouter } from "./routers/auth"
import { userRouter } from "./routers/user"
import { restaurantRouter } from "./routers/restaurant"
import { tableRouter } from "./routers/table"
import { menuRouter } from "./routers/menu"
import { bookingRouter } from "./routers/booking"
import { reviewRouter } from "./routers/review"
import { adminRouter } from "./routers/admin"

export const appRouter = router({
  auth: authRouter,
  user: userRouter,
  restaurant: restaurantRouter,
  table: tableRouter,
  menu: menuRouter,
  booking: bookingRouter,
  review: reviewRouter,
  admin: adminRouter,
})

export type AppRouter = typeof appRouter
