import { Router, type IRouter } from "express";
import healthRouter from "./health";
import roomsRouter from "./rooms";
import bookingsRouter from "./bookings";
import availabilityRouter from "./availability";
import bookingStatsRouter from "./bookingStats";
import minStayRulesRouter from "./minStayRules";
import usersRouter from "./users";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/rooms", roomsRouter);
router.use("/bookings", bookingsRouter);
router.use("/availability", availabilityRouter);
router.use("/booking-stats", bookingStatsRouter);
router.use("/min-stay-rules", minStayRulesRouter);
router.use("/users", usersRouter);

export default router;
