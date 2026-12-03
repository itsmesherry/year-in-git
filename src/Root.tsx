import { Composition } from "remotion";
import { FPS, H, TOTAL_FRAMES, W } from "./lib";
import { Video } from "./Video";
import type { Wrapped } from "./data";
import sample from "./sample/itsmesherry.json";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Wrapped"
    component={Video}
    durationInFrames={TOTAL_FRAMES}
    fps={FPS}
    width={W}
    height={H}
    defaultProps={{ d: { ...(sample as Wrapped), repoUrl: "github.com/itsmesherry/year-in-git" } }}
  />
);
