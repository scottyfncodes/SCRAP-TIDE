// The helm's feel (docs/steering/README.md).
//
// The wheel points where she should go (camera-relative, src/game/game.ts updateSail). She turns toward that heading
// at a rate that grows with how far off she is (STEER_GAIN, per second), up to her own turn rate (her speed, her hull
// and the Wide-Blade Rudder decide that, exactly as before). Held over, the follow camera keeps the target moving, so
// she settles into a steady turn of STEER_GAIN / (STEER_GAIN + CAMERA_FOLLOW) of the old instant pull's rate for the
// same wheel: 3.6 makes it 80%. The turn also builds up and eases off instead of snapping: over her spin-up time to
// her full rate (her weight on the helm: heavier hulls take longer) and off again in STEER_SETTLE of that, so she does
// not wallow on past where she was pointed when the wheel is let go.
import type { VesselId } from '../data/ship';

/** how hard she pulls toward the wheel's heading, per second of heading error */
export const STEER_GAIN = 3.6;
/** the follow camera's yaw rate toward her heading, per second (game.ts followYaw) */
export const CAMERA_FOLLOW = 0.9;
/** seconds to build up to her full turn rate: the skiff lightest, the Ironwake heaviest */
export const STEER_SPIN_UP: Record<VesselId, number> = { dinghy: 0.1, sloop: 0.13, brig: 0.16, ironwake: 0.2 };
/** easing off takes this share of the spin-up */
export const STEER_SETTLE = 0.35;

/**
 * One step of the helm: her new yaw rate (rad/s) toward the wheel's heading, `diff` radians away, given her turn rate
 * now (`turnRate`, rad/s) and her spin-up time. The caller adds `rate * dt` to her heading.
 *
 * The pull is solved implicitly (it counts her own turn this frame: K·diff / (1 + K·dt)). The follow camera moves at
 * the start of each frame, so `diff` includes this frame's camera step, which is longer on a longer frame; an explicit
 * K·diff turned that into a turn rate that wobbled with the frame times on a phone. Implicitly, a steady turn has the
 * same rate whatever the frame times.
 */
export function steerStep(yawRate: number, diff: number, turnRate: number, spinUp: number, dt: number): number {
  const want = Math.max(-turnRate, Math.min(turnRate, (diff * STEER_GAIN) / (1 + STEER_GAIN * dt)));
  const building = Math.abs(want) > Math.abs(yawRate) && want * yawRate >= 0;
  const step = (turnRate / (building ? spinUp : spinUp * STEER_SETTLE)) * dt;
  return yawRate + Math.max(-step, Math.min(step, want - yawRate));
}
