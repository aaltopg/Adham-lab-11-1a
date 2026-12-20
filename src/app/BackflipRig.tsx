import type { CSSProperties } from "react";
import {
  RIG_ELBOW_X,
  RIG_ELBOW_Y,
  RIG_HIP_X,
  RIG_HIP_Y,
  RIG_KNEE_X,
  RIG_KNEE_Y,
  RIG_NATIVE_HEIGHT,
  RIG_NATIVE_WIDTH,
  RIG_NECK_X,
  RIG_NECK_Y,
  RIG_SHOULDER_X,
  RIG_SHOULDER_Y,
  type BackflipPose,
} from "./backflipPhysics";

export type BackflipRigHandle = {
  root: SVGGElement | null;
  farThigh: SVGGElement | null;
  farShin: SVGGElement | null;
  thigh: SVGGElement | null;
  shin: SVGGElement | null;
  torso: SVGGElement | null;
  head: SVGGElement | null;
  arm: SVGGElement | null;
  forearm: SVGGElement | null;
};

export function createEmptyRigHandle(): BackflipRigHandle {
  return {
    root: null,
    farThigh: null,
    farShin: null,
    thigh: null,
    shin: null,
    torso: null,
    head: null,
    arm: null,
    forearm: null,
  };
}

export function applyPoseToRig(handle: BackflipRigHandle, pose: BackflipPose, facingRight: boolean): void {
  const mx = (x: number) => (facingRight ? RIG_NATIVE_WIDTH - x : x);
  const hipX = mx(RIG_HIP_X);
  const kneeX = mx(RIG_KNEE_X);
  const neckX = mx(RIG_NECK_X);
  const shoulderX = mx(RIG_SHOULDER_X);
  const elbowX = mx(RIG_ELBOW_X);

  handle.root?.setAttribute(
    "transform",
    `translate(${pose.hipX.toFixed(2)} ${pose.hipY.toFixed(2)}) rotate(${pose.bodyAngleDeg.toFixed(2)} ${hipX} ${RIG_HIP_Y})`,
  );
  handle.farThigh?.setAttribute(
    "transform",
    `rotate(${(pose.thighDeg * 0.94).toFixed(2)} ${hipX} ${RIG_HIP_Y})`,
  );
  handle.farShin?.setAttribute(
    "transform",
    `rotate(${(pose.kneeDeg * 0.95).toFixed(2)} ${kneeX} ${RIG_KNEE_Y})`,
  );
  handle.thigh?.setAttribute(
    "transform",
    `rotate(${pose.thighDeg.toFixed(2)} ${hipX} ${RIG_HIP_Y})`,
  );
  handle.shin?.setAttribute(
    "transform",
    `rotate(${pose.kneeDeg.toFixed(2)} ${kneeX} ${RIG_KNEE_Y})`,
  );
  handle.torso?.setAttribute(
    "transform",
    `rotate(${pose.torsoOffsetDeg.toFixed(2)} ${hipX} ${RIG_HIP_Y})`,
  );
  handle.head?.setAttribute(
    "transform",
    `rotate(${pose.headDeg.toFixed(2)} ${neckX} ${RIG_NECK_Y})`,
  );
  handle.arm?.setAttribute(
    "transform",
    `rotate(${pose.armDeg.toFixed(2)} ${shoulderX} ${RIG_SHOULDER_Y})`,
  );
  handle.forearm?.setAttribute(
    "transform",
    `rotate(${pose.elbowDeg.toFixed(2)} ${elbowX} ${RIG_ELBOW_Y})`,
  );
}

type Props = {
  idPrefix: string;
  facingRight: boolean;
  handle: BackflipRigHandle;
  opacity?: number;
};

/**
 * Lightweight, glitch-free articulated SVG rig sliced cleanly from Adham's side-profile render
 * (adham_270.png facing left, adham_090.png facing right) in native 640x880 coordinates.
 *
 * Uses tight joint caps matched to jacket/pants tones and a single clean vector far-leg silhouette
 * so limbs bend sharply with zero gaps, torn collar edges, or duplicate shoes.
 */
export default function BackflipRig({ idPrefix, facingRight, handle, opacity = 1 }: Props) {
  const src = facingRight
    ? "/assets/aistudio/turntable/adham_090.png"
    : "/assets/aistudio/turntable/adham_270.png";
  const mirrorTransform = facingRight ? `translate(${RIG_NATIVE_WIDTH} 0) scale(-1 1)` : undefined;
  const mx = (x: number) => (facingRight ? RIG_NATIVE_WIDTH - x : x);
  const farOffset = facingRight ? -16 : 16;

  const headClipId = `${idPrefix}-head-clip`;
  const torsoMaskId = `${idPrefix}-torso-mask`;
  const thighClipId = `${idPrefix}-thigh-clip`;
  const shinClipId = `${idPrefix}-shin-clip`;
  const upperArmClipId = `${idPrefix}-uarm-clip`;
  const forearmClipId = `${idPrefix}-farm-clip`;

  const img = (extraProps?: { clipPath?: string; mask?: string; style?: CSSProperties }) => (
    <image
      href={src}
      x={0}
      y={0}
      width={RIG_NATIVE_WIDTH}
      height={RIG_NATIVE_HEIGHT}
      preserveAspectRatio="none"
      style={{ pointerEvents: "none", ...extraProps?.style }}
      clipPath={extraProps?.clipPath}
      mask={extraProps?.mask}
    />
  );

  return (
    <g opacity={opacity} style={{ pointerEvents: "none" }}>
      <defs>
        {/* Head clipped tightly above the purple jacket collar so tilting never drags collar chunks */}
        <clipPath id={headClipId}>
          <path
            d="M 206 38 L 392 38 L 392 214 Q 354 236 312 240 Q 270 236 232 222 L 206 184 Z"
            transform={mirrorTransform}
          />
        </clipPath>

        {/* Torso + backpack + purple collar; only the narrow hanging arm sleeve interior is carved out */}
        <mask id={torsoMaskId} maskUnits="userSpaceOnUse" x="0" y="0" width={RIG_NATIVE_WIDTH} height={RIG_NATIVE_HEIGHT}>
          <g transform={mirrorTransform}>
            <path
              d="M 220 226 L 442 226 L 442 476 L 220 476 Z"
              fill="white"
            />
            <rect x="284" y="314" width="54" height="114" rx="24" fill="black" />
            <rect x="264" y="418" width="60" height="62" rx="22" fill="black" />
          </g>
        </mask>

        {/* Clean full thigh slice starting below jacket hem; minimal outer-front cut avoids losing thigh volume */}
        <clipPath id={thighClipId}>
          <path
            d="M 244 468 L 352 468 L 344 662 Q 302 680 258 662 Z"
            transform={mirrorTransform}
          />
        </clipPath>

        {/* Near shin + single sneaker slice */}
        <clipPath id={shinClipId}>
          <path
            d="M 262 636 Q 304 618 348 636 L 368 784 L 368 870 L 202 870 L 202 786 L 266 748 Z"
            transform={mirrorTransform}
          />
        </clipPath>

        {/* Upper arm sleeve with rounded shoulder & elbow caps */}
        <clipPath id={upperArmClipId}>
          <rect x="278" y="286" width="68" height="138" rx="34" transform={mirrorTransform} />
        </clipPath>

        {/* Forearm + purple cuff + gloved hand */}
        <clipPath id={forearmClipId}>
          <path
            d="M 272 396 Q 302 380 332 396 L 322 552 L 238 552 L 238 476 Z"
            transform={mirrorTransform}
          />
        </clipPath>
      </defs>

      <g
        ref={(el) => {
          handle.root = el;
        }}
      >
        {/* Subtle far-side leg silhouette (2 crisp vector shapes -> zero duplicate shoes & ultra-fast rendering) */}
        <g
          transform={`translate(${farOffset} -6)`}
          opacity="0.72"
        >
          <g
            ref={(el) => {
              handle.farThigh = el;
            }}
          >
            <rect
              x={mx(300) - 34}
              y={RIG_HIP_Y - 10}
              width="68"
              height="196"
              rx="32"
              fill="#1c1c26"
            />
            <g
              ref={(el) => {
                handle.farShin = el;
              }}
            >
              <rect
                x={mx(306) - 29}
                y={RIG_KNEE_Y - 10}
                width="58"
                height="182"
                rx="26"
                fill="#191922"
              />
              {/* Far sneaker silhouette */}
              <path
                d={`M ${mx(344)} ${RIG_FOOT_Y_OFFSET()} L ${mx(218)} ${RIG_FOOT_Y_OFFSET()} Q ${mx(210)} 822 ${mx(236)} 806 L ${mx(282)} 786 L ${mx(346)} 786 Z`}
                fill="#1a2238"
              />
              <rect
                x={facingRight ? mx(344) : mx(344)}
                y="842"
                width="124"
                height="14"
                rx="6"
                fill="#4a5568"
                transform={`translate(${facingRight ? 0 : -124} 0)`}
              />
            </g>
          </g>
        </g>

        {/* Near Leg: thigh (pivots at hip) + shin/sneaker (pivots at knee) */}
        <g
          ref={(el) => {
            handle.thigh = el;
          }}
        >
          {/* Rounded charcoal pants joint cap at hip & knee to prevent bending gaps */}
          <rect
            x={mx(298) - 42}
            y={RIG_HIP_Y - 18}
            width="84"
            height="196"
            rx="40"
            fill="#2b2a30"
          />
          {img({ clipPath: `url(#${thighClipId})` })}
          <circle cx={mx(302)} cy={RIG_KNEE_Y} r="36" fill="#2c2b32" />
          <g
            ref={(el) => {
              handle.shin = el;
            }}
          >
            {img({ clipPath: `url(#${shinClipId})` })}
          </g>
        </g>

        {/* Torso + Backpack + Head + Near Arm (all pivot from the hip) */}
        <g
          ref={(el) => {
            handle.torso = el;
          }}
        >
          {/* Matched dark navy jacket backing so swinging the arm never reveals a hole */}
          <rect
            x={mx(310) - 34}
            y="302"
            width="68"
            height="156"
            rx="28"
            fill="#21283e"
          />
          {/* Rounded neck fill inside collar */}
          <ellipse cx={mx(310)} cy="242" rx="28" ry="20" fill="#c98863" />
          {img({ mask: `url(#${torsoMaskId})` })}

          {/* Head (pivots at neck) */}
          <g
            ref={(el) => {
              handle.head = el;
            }}
          >
            {img({ clipPath: `url(#${headClipId})` })}
          </g>

          {/* Near Arm (pivots at shoulder) + Forearm/Hand (pivots at elbow) */}
          <g
            ref={(el) => {
              handle.arm = el;
            }}
          >
            <circle cx={mx(RIG_SHOULDER_X)} cy={RIG_SHOULDER_Y} r="30" fill="#2a2d47" />
            {img({ clipPath: `url(#${upperArmClipId})` })}
            <circle cx={mx(RIG_ELBOW_X)} cy={RIG_ELBOW_Y} r="24" fill="#252c44" />
            <g
              ref={(el) => {
                handle.forearm = el;
              }}
            >
              {img({ clipPath: `url(#${forearmClipId})` })}
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

function RIG_FOOT_Y_OFFSET(): number {
  return 852;
}
