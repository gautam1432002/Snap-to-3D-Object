import React, { useId } from 'react';
import Svg, {
  Defs,
  RadialGradient,
  LinearGradient as SvgLinearGradient,
  Stop,
  Ellipse,
  Path,
  Rect,
  Circle,
  Line,
  G,
} from 'react-native-svg';

export interface CraftIconProps {
  size?: number;
  tone?: 'brand' | 'light';
}

export interface NavCraftIconProps {
  size?: number;
  active?: boolean;
}

function useSafeSvgId(prefix: string): string {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return `${prefix}_${raw}`;
}

/**
 * 3D Claymorphic Golden-Amber Origami Star/Bird Crest (`MakerBadgeIcon`):
 * 4-layer clay recipe: tinted base shadow -> off-center RadialGradient matte clay ->
 * bottom-right crescent volume shade -> glossy upper-left specular gleam.
 */
export function MakerBadgeIcon({ size = 28 }: CraftIconProps) {
  const id = useSafeSvgId('clay_maker');
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <RadialGradient id={`${id}_gold`} cx="32%" cy="28%" r="72%">
          <Stop offset="0%" stopColor="#FFE8B6" />
          <Stop offset="52%" stopColor="#FFB020" />
          <Stop offset="100%" stopColor="#E67A00" />
        </RadialGradient>
        <RadialGradient id={`${id}_wing`} cx="32%" cy="28%" r="72%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="55%" stopColor="#D6ECFF" />
          <Stop offset="100%" stopColor="#7BB8FF" />
        </RadialGradient>
      </Defs>

      {/* Layer 1: Soft Colored Contact Shadow */}
      <Ellipse cx="20" cy="34.5" rx="12" ry="3.2" fill="#B45309" opacity={0.26} />

      {/* Layer 2: Plump Golden-Amber Rounded Star Cushion */}
      <Path
        d="M20,5 C22.2,5 23.6,10.5 25.2,11.7 C26.8,12.9 32.5,12.5 33.2,14.6 C33.9,16.7 29.4,20.2 28.8,22.2 C28.2,24.2 30.8,29.5 29,30.9 C27.2,32.3 22.3,29.2 20,29.2 C17.7,29.2 12.8,32.3 11,30.9 C9.2,29.5 11.8,24.2 11.2,22.2 C10.6,20.2 6.1,16.7 6.8,14.6 C7.5,12.5 13.2,12.9 14.8,11.7 C16.4,10.5 17.8,5 20,5 Z"
        fill={`url(#${id}_gold)`}
      />

      {/* Layer 3: Soft Bottom-Right Crescent Shading */}
      <Path
        d="M28.8,22.2 C28.2,24.2 30.8,29.5 29,30.9 C27.2,32.3 22.3,29.2 20,29.2 C24.5,27.8 27.6,24.5 28.8,22.2 Z"
        fill="#9A3412"
        opacity={0.22}
      />

      {/* Plump Sculpted Origami Bird Swoop Front Wing */}
      <Path
        d="M12,21.5 C12,17.2 21.5,12.5 27,13.5 C29.5,14 28.2,21.8 23.5,24.2 C19,26.5 12,24.8 12,21.5 Z"
        fill={`url(#${id}_wing)`}
      />
      <Path
        d="M14,23 C18.5,24.6 24.5,23.2 27.2,17.8 C27.5,21 25,23.8 21.5,25 C18,26 14.8,24.8 14,23 Z"
        fill="#1E40AF"
        opacity={0.22}
      />

      {/* Layer 4: Upper-Left Glossy Clay Specular Dots */}
      <Ellipse
        cx="16.2"
        cy="12.2"
        rx="2.6"
        ry="1.5"
        transform="rotate(-24 16.2 12.2)"
        fill="#FFFFFF"
        opacity={0.72}
      />
      <Ellipse
        cx="18"
        cy="17.8"
        rx="3.2"
        ry="1.4"
        transform="rotate(-18 18 17.8)"
        fill="#FFFFFF"
        opacity={0.7}
      />
    </Svg>
  );
}

/**
 * 3D Claymorphic Pastel-Coral & Sky-Blue Craft Scissors + Floating Paper Ribbon.
 */
export function ScissorsLiftIcon({ size = 24 }: CraftIconProps) {
  const id = useSafeSvgId('clay_scis');
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <RadialGradient id={`${id}_blade`} cx="32%" cy="28%" r="72%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="58%" stopColor="#DCE8F8" />
          <Stop offset="100%" stopColor="#94B3D8" />
        </RadialGradient>
        <RadialGradient id={`${id}_coral`} cx="32%" cy="28%" r="72%">
          <Stop offset="0%" stopColor="#FFB3C1" />
          <Stop offset="55%" stopColor="#FF5A6E" />
          <Stop offset="100%" stopColor="#C81E42" />
        </RadialGradient>
        <RadialGradient id={`${id}_sky`} cx="32%" cy="28%" r="72%">
          <Stop offset="0%" stopColor="#BAE6FD" />
          <Stop offset="55%" stopColor="#38BDF8" />
          <Stop offset="100%" stopColor="#0284C7" />
        </RadialGradient>
      </Defs>

      {/* Contact Shadow */}
      <Ellipse cx="20" cy="35" rx="13" ry="3" fill="#0F2D55" opacity={0.22} />

      {/* Curled Dotted Paper Ribbon */}
      <Path
        d="M23,19 C26,12 31,14 34,9"
        fill="none"
        stroke="#FF5A6E"
        strokeWidth="2.8"
        strokeDasharray="3.5 3.5"
        strokeLinecap="round"
      />

      {/* Rounded Clay Blades */}
      <Path
        d="M15,18.2 L31.5,10.5 C33.8,9.5 35,12.5 32.8,14 L18,22 Z"
        fill={`url(#${id}_blade)`}
      />
      <Path
        d="M15,21.8 L31.5,29.5 C33.8,30.5 35,27.5 32.8,26 L18,18 Z"
        fill={`url(#${id}_blade)`}
      />
      <Path d="M18,20 L33,27.5 C32.2,29.2 30.5,29 29,28.2 L17.5,22 Z" fill="#475569" opacity={0.22} />

      {/* Plump Coral Top Finger Loop */}
      <Circle cx="10.5" cy="13" r="6.2" fill={`url(#${id}_coral)`} />
      <Circle cx="10.5" cy="13" r="2.4" fill="#FFFFFF" />
      <Ellipse
        cx="8.6"
        cy="9.8"
        rx="2.3"
        ry="1.2"
        transform="rotate(-25 8.6 9.8)"
        fill="#FFFFFF"
        opacity={0.7}
      />

      {/* Plump Sky-Blue Bottom Finger Loop */}
      <Circle cx="10.5" cy="27" r="6.2" fill={`url(#${id}_sky)`} />
      <Circle cx="10.5" cy="27" r="2.4" fill="#FFFFFF" />
      <Ellipse
        cx="8.6"
        cy="23.8"
        rx="2.3"
        ry="1.2"
        transform="rotate(-25 8.6 23.8)"
        fill="#FFFFFF"
        opacity={0.7}
      />

      {/* Golden Clay Pivot Dome */}
      <Circle cx="19" cy="20" r="2.8" fill="#FFB020" />
      <Circle cx="18.2" cy="19.1" r="1" fill="#FFFFFF" opacity={0.75} />
    </Svg>
  );
}

/**
 * 3D Claymorphic Soft-Cornered Chunky Isometric Cube in Sky-Blue, Mint & Lilac Clay.
 */
export function OrigamiCubeIcon({ size = 26 }: CraftIconProps) {
  const id = useSafeSvgId('clay_cube');
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <RadialGradient id={`${id}_top`} cx="32%" cy="28%" r="72%">
          <Stop offset="0%" stopColor="#FFF7ED" />
          <Stop offset="45%" stopColor="#BAE6FD" />
          <Stop offset="100%" stopColor="#60A5FA" />
        </RadialGradient>
        <RadialGradient id={`${id}_left`} cx="28%" cy="26%" r="75%">
          <Stop offset="0%" stopColor="#DDD6FE" />
          <Stop offset="55%" stopColor="#A78BFA" />
          <Stop offset="100%" stopColor="#6D28D9" />
        </RadialGradient>
        <RadialGradient id={`${id}_right`} cx="35%" cy="28%" r="75%">
          <Stop offset="0%" stopColor="#D1FAE5" />
          <Stop offset="55%" stopColor="#34D399" />
          <Stop offset="100%" stopColor="#059669" />
        </RadialGradient>
      </Defs>

      {/* Contact Shadow */}
      <Ellipse cx="20" cy="35.2" rx="12.5" ry="3.2" fill="#1E3A8A" opacity={0.24} />

      {/* Plump Rounded Clay Cube Outer Cushion */}
      <Path
        d="M18.2,5.6 C19.3,5 20.7,5 21.8,5.6 L32.2,11.5 C33.3,12.1 34,13.3 34,14.6 L34,25.4 C34,26.7 33.3,27.9 32.2,28.5 L21.8,34.4 C20.7,35 19.3,35 18.2,34.4 L7.8,28.5 C6.7,27.9 6,26.7 6,25.4 L6,14.6 C6,13.3 6.7,12.1 7.8,11.5 Z"
        fill="#FFFFFF"
      />

      {/* Top Sky-Blue Rounded Clay Face */}
      <Path
        d="M18.6,6.4 C19.5,5.9 20.5,5.9 21.4,6.4 L31.8,12.2 C32.4,12.6 32.4,13.4 31.8,13.8 L21.4,19.6 C20.5,20.1 19.5,20.1 18.6,19.6 L8.2,13.8 C7.6,13.4 7.6,12.6 8.2,12.2 Z"
        fill={`url(#${id}_top)`}
      />

      {/* Left Lilac Clay Face */}
      <Path
        d="M7.2,14.2 C7.2,13.6 7.8,13.2 8.4,13.5 L18.5,19.2 C19.1,19.5 19.5,20.2 19.5,20.9 L19.5,32.5 C19.5,33.1 18.8,33.5 18.2,33.2 L8.4,27.6 C7.7,27.2 7.2,26.4 7.2,25.5 Z"
        fill={`url(#${id}_left)`}
      />

      {/* Right Mint Clay Face */}
      <Path
        d="M32.8,14.2 C32.8,13.6 32.2,13.2 31.6,13.5 L21.5,19.2 C20.9,19.5 20.5,20.2 20.5,20.9 L20.5,32.5 C20.5,33.1 21.2,33.5 21.8,33.2 L31.6,27.6 C32.3,27.2 32.8,26.4 32.8,25.5 Z"
        fill={`url(#${id}_right)`}
      />

      {/* Soft Bottom-Right Inner Volume Crescent */}
      <Path
        d="M32.8,21 L32.8,25.5 C32.8,26.4 32.3,27.2 31.6,27.6 L21.8,33.2 C21.2,33.5 20.5,33.1 20.5,32.5 L20.5,29 C25.5,28.2 30.2,25.2 32.8,21 Z"
        fill="#064E3B"
        opacity={0.22}
      />

      {/* Glossy Upper-Left Clay Specular */}
      <Ellipse
        cx="16.5"
        cy="10.8"
        rx="4.2"
        ry="2"
        transform="rotate(-14 16.5 10.8)"
        fill="#FFFFFF"
        opacity={0.72}
      />
      <Ellipse
        cx="10.2"
        cy="18.2"
        rx="1.6"
        ry="3.2"
        fill="#FFFFFF"
        opacity={0.42}
      />
    </Svg>
  );
}

/**
 * 3D Claymorphic Squishy Teardrop Flame (Sunny Yellow -> Tangerine -> Coral Clay).
 */
export function StreakFlameIcon({ size = 20 }: CraftIconProps) {
  const id = useSafeSvgId('clay_flame');
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <RadialGradient id={`${id}_outer`} cx="32%" cy="28%" r="72%">
          <Stop offset="0%" stopColor="#FFD166" />
          <Stop offset="48%" stopColor="#FF8C24" />
          <Stop offset="100%" stopColor="#E11D48" />
        </RadialGradient>
        <RadialGradient id={`${id}_core`} cx="35%" cy="30%" r="70%">
          <Stop offset="0%" stopColor="#FFFBEB" />
          <Stop offset="65%" stopColor="#FDE047" />
          <Stop offset="100%" stopColor="#FFB020" />
        </RadialGradient>
      </Defs>

      {/* Colored Shadow */}
      <Ellipse cx="20" cy="35" rx="10.5" ry="2.8" fill="#E11D48" opacity={0.26} />

      {/* Plump Outer Clay Flame */}
      <Path
        d="M21,4.5 C25,11 31,14.5 31,22.5 C31,29.2 26,34 20,34 C14,34 9,29.2 9,22.8 C9,16.8 12.6,13.5 14.5,11.6 C15,14.8 16.8,15.8 18,15 C16.8,10.2 18.4,7.2 21,4.5 Z"
        fill={`url(#${id}_outer)`}
      />

      {/* Bottom-Right Rim Shading */}
      <Path
        d="M31,22.5 C31,29.2 26,34 20,34 C17,34 14.5,32.8 13,31 C19.5,31.2 26.5,27 29.8,19.5 C30.6,20.4 31,21.4 31,22.5 Z"
        fill="#9F1239"
        opacity={0.24}
      />

      {/* Sunny Yellow Inner Clay Drop */}
      <Path
        d="M20,17.2 C22.5,20.5 25,22.6 25,26 C25,29 22.8,31.2 20,31.2 C17.2,31.2 15,29 15,26 C15,22.8 17.5,20 20,17.2 Z"
        fill={`url(#${id}_core)`}
      />

      {/* Cute Upper-Left Gloss Pill */}
      <Ellipse
        cx="14.5"
        cy="19.5"
        rx="1.8"
        ry="3.6"
        transform="rotate(14 14.5 19.5)"
        fill="#FFFFFF"
        opacity={0.68}
      />
    </Svg>
  );
}

/**
 * 3D Claymorphic Matte-White & Royal-Blue Mini Printer + Plump Blueprint Sheet.
 */
export function PrintSheetIcon({ size = 26 }: CraftIconProps) {
  const id = useSafeSvgId('clay_print');
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <RadialGradient id={`${id}_body`} cx="30%" cy="25%" r="75%">
          <Stop offset="0%" stopColor="#7CC2FF" />
          <Stop offset="55%" stopColor="#246BFD" />
          <Stop offset="100%" stopColor="#1E3A8A" />
        </RadialGradient>
        <RadialGradient id={`${id}_paper`} cx="32%" cy="28%" r="75%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="100%" stopColor="#E2EEFF" />
        </RadialGradient>
      </Defs>

      {/* Contact Shadow */}
      <Ellipse cx="20" cy="35.2" rx="13.5" ry="3" fill="#1D4ED8" opacity={0.25} />

      {/* Top Paper Feed Cushion */}
      <Rect x="11" y="4.5" width="18" height="10" rx="4" fill={`url(#${id}_paper)`} />

      {/* Chunky Matte Royal-Blue Clay Printer Body */}
      <Rect x="4.5" y="11" width="31" height="15.5" rx="6.8" fill={`url(#${id}_body)`} />

      {/* Bottom-Right Crescent Shading on Printer Body */}
      <Path
        d="M35.5,19.5 L35.5,20 C35.5,23.6 32.6,26.5 29,26.5 L11,26.5 C9,26.5 7.2,25.5 6.2,24 C15.5,25 28,23.5 35.5,19.5 Z"
        fill="#0F172A"
        opacity={0.24}
      />

      {/* Plump Emerging Blueprint Paper Cushion */}
      <Rect x="9.5" y="20" width="21" height="14" rx="4.2" fill={`url(#${id}_paper)`} />

      {/* Soft Red Cut & Blue Fold Marks */}
      <Path
        d="M15,24 C15,23.2 16,22.8 16.6,23.4 L21,27.8 C21.5,28.3 21.1,29.3 20.4,29.3 L16,29.3 C15.4,29.3 15,28.8 15,28.2 Z"
        fill="#FF5A6E"
      />
      <Path
        d="M24,23.8 L24,29.5"
        stroke="#246BFD"
        strokeWidth="2.2"
        strokeDasharray="2.5 2"
        strokeLinecap="round"
      />

      {/* Glossy LED + Upper-Left Specular */}
      <Circle cx="29.5" cy="15.8" r="2" fill="#A7F3D0" />
      <Ellipse
        cx="11.5"
        cy="14.2"
        rx="4"
        ry="1.5"
        fill="#FFFFFF"
        opacity={0.58}
      />
    </Svg>
  );
}

/**
 * 3D Claymorphic Golden Trophy Cup Illustration.
 */
export function TrophyCraftIcon({ size = 26 }: CraftIconProps) {
  const id = useSafeSvgId('clay_trophy');
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <RadialGradient id={`${id}_gold`} cx="32%" cy="28%" r="74%">
          <Stop offset="0%" stopColor="#FFF3C4" />
          <Stop offset="50%" stopColor="#FFB020" />
          <Stop offset="100%" stopColor="#D97706" />
        </RadialGradient>
        <RadialGradient id={`${id}_base`} cx="32%" cy="28%" r="74%">
          <Stop offset="0%" stopColor="#60A5FA" />
          <Stop offset="100%" stopColor="#1E3A8A" />
        </RadialGradient>
      </Defs>

      <Ellipse cx="20" cy="35.5" rx="11.5" ry="2.8" fill="#B45309" opacity={0.26} />

      {/* Plump Clay Handles */}
      <Path
        d="M11.5,9.5 L7.5,9.5 C5.2,9.5 5,16.5 11.2,17.8"
        fill="none"
        stroke="#F59E0B"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <Path
        d="M28.5,9.5 L32.5,9.5 C34.8,9.5 35,16.5 28.8,17.8"
        fill="none"
        stroke="#F59E0B"
        strokeWidth="3.8"
        strokeLinecap="round"
      />

      {/* Stem & Rounded Pedestal */}
      <Rect x="17" y="23" width="6" height="6" rx="2.5" fill="#F59E0B" />
      <Rect x="11" y="27.5" width="18" height="6" rx="3" fill={`url(#${id}_base)`} />

      {/* Sculpted Golden Bowl */}
      <Path
        d="M10.5,6.5 C10.5,5.5 11.4,4.8 12.5,4.8 L27.5,4.8 C28.6,4.8 29.5,5.5 29.5,6.5 L28.2,17.5 C27.6,22.2 24,25 20,25 C16,25 12.4,22.2 11.8,17.5 Z"
        fill={`url(#${id}_gold)`}
      />

      {/* Bottom-Right Crescent Shadow */}
      <Path
        d="M29,12 L28.2,17.5 C27.6,22.2 24,25 20,25 C22.8,23.2 25.5,19 29,12 Z"
        fill="#9A3412"
        opacity={0.22}
      />

      {/* Soft White Star & Specular Gleam */}
      <Circle cx="20" cy="14" r="3.4" fill="#FFFBEB" opacity={0.92} />
      <Ellipse
        cx="14.5"
        cy="9.5"
        rx="2.2"
        ry="3.8"
        transform="rotate(-12 14.5 9.5)"
        fill="#FFFFFF"
        opacity={0.62}
      />
    </Svg>
  );
}

/**
 * 3D Claymorphic Puffy Rosette Ribbon Badge.
 */
export function RibbonBadgeIcon({ size = 26 }: CraftIconProps) {
  const id = useSafeSvgId('clay_ribbon');
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <RadialGradient id={`${id}_med`} cx="32%" cy="28%" r="72%">
          <Stop offset="0%" stopColor="#93C5FD" />
          <Stop offset="55%" stopColor="#3B82F6" />
          <Stop offset="100%" stopColor="#1D4ED8" />
        </RadialGradient>
        <RadialGradient id={`${id}_center`} cx="32%" cy="28%" r="72%">
          <Stop offset="0%" stopColor="#FFFBEB" />
          <Stop offset="100%" stopColor="#FFD166" />
        </RadialGradient>
      </Defs>

      <Ellipse cx="20" cy="35.2" rx="10.5" ry="2.8" fill="#1D4ED8" opacity={0.24} />

      {/* Plump Trailing Ribbons */}
      <Path
        d="M13.5,21.5 L10,33.5 L15.5,30.8 L18.5,33.5 L19,21.5 Z"
        fill="#FF5A6E"
      />
      <Path
        d="M26.5,21.5 L30,33.5 L24.5,30.8 L21.5,33.5 L21,21.5 Z"
        fill="#FF8C24"
      />

      {/* Plump Circular Medallion */}
      <Circle cx="20" cy="15.5" r="11.2" fill={`url(#${id}_med)`} />
      <Path
        d="M29.8,11 C31.8,15.5 29.8,22.2 24.5,25.2 C21.5,26.8 18,26.8 15.5,25.6 C22,25.4 27.6,20.2 29.8,11 Z"
        fill="#1E3A8A"
        opacity={0.24}
      />

      {/* Golden Clay Center & Check */}
      <Circle cx="20" cy="15.5" r="6.4" fill={`url(#${id}_center)`} />
      <Path
        d="M17.2,15.5 L19.2,17.6 L23.2,13.4"
        fill="none"
        stroke="#0F2238"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Upper-Left Specular */}
      <Ellipse
        cx="13.5"
        cy="9.2"
        rx="3"
        ry="1.5"
        transform="rotate(-32 13.5 9.2)"
        fill="#FFFFFF"
        opacity={0.68}
      />
    </Svg>
  );
}

/**
 * 3D Claymorphic Glossy Camera Orb Icon.
 * Use `tone="light"` inside dark circular orb backgrounds.
 */
export function CameraLensIcon({ size = 26, tone = 'brand' }: CraftIconProps) {
  const id = useSafeSvgId('clay_cam');
  const isLight = tone === 'light';

  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <RadialGradient id={`${id}_body`} cx="32%" cy="28%" r="75%">
          <Stop offset="0%" stopColor={isLight ? '#FFFFFF' : '#7CC2FF'} />
          <Stop offset="58%" stopColor={isLight ? '#E6F1FF' : '#2B6EF5'} />
          <Stop offset="100%" stopColor={isLight ? '#B8D4F5' : '#1D4ED8'} />
        </RadialGradient>
        <RadialGradient id={`${id}_lens`} cx="34%" cy="30%" r="72%">
          <Stop offset="0%" stopColor="#67E8F9" />
          <Stop offset="52%" stopColor="#246BFD" />
          <Stop offset="100%" stopColor="#0F172A" />
        </RadialGradient>
      </Defs>

      {!isLight && (
        <Ellipse cx="20" cy="35.2" rx="13.5" ry="2.8" fill="#1D4ED8" opacity={0.24} />
      )}

      {/* Rounded Clay Viewfinder Bump */}
      <Rect
        x="14"
        y="6.5"
        width="12"
        height="7"
        rx="3.5"
        fill={isLight ? '#F8FBFF' : '#FFD166'}
      />

      {/* Plump Matte Camera Body */}
      <Rect x="4.5" y="10.5" width="31" height="22.5" rx="8" fill={`url(#${id}_body)`} />

      {/* Bottom-Right Crescent Shading */}
      <Path
        d="M35.5,24 L35.5,25 C35.5,29.4 31.9,33 27.5,33 L12.5,33 C10,33 7.8,31.8 6.4,30 C16.5,31.5 29,29.8 35.5,24 Z"
        fill={isLight ? '#64748B' : '#0F172A'}
        opacity={0.2}
      />

      {/* Plump Outer Lens Ring */}
      <Circle cx="20" cy="21.8" r="8.2" fill={isLight ? '#1E293B' : '#FFFFFF'} />
      <Circle cx="20" cy="21.8" r="5.6" fill={`url(#${id}_lens)`} />

      {/* Specular Highlights */}
      <Circle cx="18" cy="19.8" r="1.7" fill="#FFFFFF" opacity={0.85} />
      <Circle cx="29.5" cy="15.2" r="1.9" fill={isLight ? '#FFB020' : '#FEF08A'} />
      <Ellipse
        cx="11"
        cy="14"
        rx="3.4"
        ry="1.4"
        transform="rotate(-18 11 14)"
        fill="#FFFFFF"
        opacity={0.7}
      />
    </Svg>
  );
}

/**
 * 3D Claymorphic Mint-Green & Sky Cloud/Server Pod.
 */
export function ServerNodeIcon({ size = 22 }: CraftIconProps) {
  const id = useSafeSvgId('clay_srv');
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <RadialGradient id={`${id}_pod`} cx="32%" cy="28%" r="74%">
          <Stop offset="0%" stopColor="#D1FAE5" />
          <Stop offset="55%" stopColor="#34D399" />
          <Stop offset="100%" stopColor="#059669" />
        </RadialGradient>
        <RadialGradient id={`${id}_cap`} cx="32%" cy="28%" r="74%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="100%" stopColor="#BAE6FD" />
        </RadialGradient>
      </Defs>

      <Ellipse cx="20" cy="35" rx="13" ry="2.8" fill="#059669" opacity={0.24} />

      {/* Lower Mint Clay Pod */}
      <Rect x="5.5" y="19.5" width="29" height="12.5" rx="6.2" fill={`url(#${id}_pod)`} />
      {/* Upper Sky-White Clay Pod */}
      <Rect x="5.5" y="7" width="29" height="12.5" rx="6.2" fill={`url(#${id}_cap)`} />

      {/* Status LED Pearls */}
      <Circle cx="12" cy="13.2" r="2.2" fill="#246BFD" />
      <Circle cx="12" cy="25.8" r="2.2" fill="#FEF08A" />
      <Rect x="17.5" y="11.8" width="11" height="2.8" rx="1.4" fill="#64748B" opacity={0.45} />
      <Rect x="17.5" y="24.4" width="11" height="2.8" rx="1.4" fill="#FFFFFF" opacity={0.7} />

      {/* Glossy Specular */}
      <Ellipse cx="13" cy="9.6" rx="4.2" ry="1.3" fill="#FFFFFF" opacity={0.78} />
    </Svg>
  );
}

/**
 * Navbar Home Icon:
 * - Resting (`!active`): Clean skeleton outline with thick pure black borders (`#000000`)
 * - Pointed (`active`): Vibrant 3D claymorphic house with warm clay roof & gloss dot
 */
export function NavHomeIcon({ size = 22, active = false }: NavCraftIconProps) {
  const id = useSafeSvgId('nav_home');

  if (!active) {
    return (
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Path
          d="M5.5,14 L16,5.5 L26.5,14"
          fill="none"
          stroke="#000000"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M8.5,12.2 L8.5,24.2 C8.5,25.5 9.5,26.5 10.8,26.5 L21.2,26.5 C22.5,26.5 23.5,25.5 23.5,24.2 L23.5,12.2"
          fill="none"
          stroke="#000000"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Rect
          x="13.2"
          y="18.2"
          width="5.6"
          height="8.3"
          rx="2.6"
          fill="none"
          stroke="#000000"
          strokeWidth="2.4"
        />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Defs>
        <RadialGradient id={`${id}_roof`} cx="32%" cy="28%" r="75%">
          <Stop offset="0%" stopColor="#FFE8A3" />
          <Stop offset="100%" stopColor="#FF9F1C" />
        </RadialGradient>
        <RadialGradient id={`${id}_wall`} cx="32%" cy="28%" r="75%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="100%" stopColor="#BAE6FD" />
        </RadialGradient>
      </Defs>
      <Path
        d="M7.5,14.5 L16,7.5 L24.5,14.5 L24.5,24 C24.5,25.7 23.2,27 21.5,27 L10.5,27 C8.8,27 7.5,25.7 7.5,24 Z"
        fill={`url(#${id}_wall)`}
      />
      <Path
        d="M4.8,14.5 C4,13.7 4.1,12.4 5,11.6 L14.4,4.4 C15.3,3.7 16.7,3.7 17.6,4.4 L27,11.6 C27.9,12.4 28,13.7 27.2,14.5 C26.4,15.3 25.1,15.3 24.2,14.5 L16,8.2 L7.8,14.5 C6.9,15.3 5.6,15.3 4.8,14.5 Z"
        fill={`url(#${id}_roof)`}
      />
      <Rect x="13" y="18" width="6" height="9" rx="3" fill="#246BFD" />
      <Circle cx="13.5" cy="7.5" r="1.3" fill="#FFFFFF" opacity={0.75} />
    </Svg>
  );
}

/**
 * Navbar Packs Icon:
 * - Resting (`!active`): Clean skeleton cube with thick pure black borders (`#000000`)
 * - Pointed (`active`): Vibrant 3D claymorphic craft cube in gold/sky/blue
 */
export function NavPacksIcon({ size = 22, active = false }: NavCraftIconProps) {
  const id = useSafeSvgId('nav_packs');

  if (!active) {
    return (
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Path
          d="M15.1,5.2 C15.7,4.8 16.3,4.8 16.9,5.2 L25,9.9 C25.6,10.2 26,10.9 26,11.6 L26,20.4 C26,21.1 25.6,21.8 25,22.1 L16.9,26.8 C16.3,27.2 15.7,27.2 15.1,26.8 L7,22.1 C6.4,21.8 6,21.1 6,20.4 L6,11.6 C6,10.9 6.4,10.2 7,9.9 Z"
          fill="none"
          stroke="#000000"
          strokeWidth="2.55"
          strokeLinejoin="round"
        />
        <Line
          x1="6.4"
          y1="10.8"
          x2="16"
          y2="16.2"
          stroke="#000000"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <Line
          x1="25.6"
          y1="10.8"
          x2="16"
          y2="16.2"
          stroke="#000000"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <Line
          x1="16"
          y1="16.2"
          x2="16"
          y2="26.6"
          stroke="#000000"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Defs>
        <RadialGradient id={`${id}_top`} cx="32%" cy="28%" r="72%">
          <Stop offset="0%" stopColor="#FFF7ED" />
          <Stop offset="100%" stopColor="#FFD166" />
        </RadialGradient>
        <RadialGradient id={`${id}_left`} cx="30%" cy="28%" r="74%">
          <Stop offset="0%" stopColor="#BAE6FD" />
          <Stop offset="100%" stopColor="#38BDF8" />
        </RadialGradient>
        <RadialGradient id={`${id}_right`} cx="30%" cy="28%" r="74%">
          <Stop offset="0%" stopColor="#93C5FD" />
          <Stop offset="100%" stopColor="#246BFD" />
        </RadialGradient>
      </Defs>
      <Path
        d="M15,4.8 C15.6,4.4 16.4,4.4 17,4.8 L25.6,9.8 C26.2,10.2 26.2,11 25.6,11.4 L17,16.4 C16.4,16.8 15.6,16.8 15,16.4 L6.4,11.4 C5.8,11 5.8,10.2 6.4,9.8 Z"
        fill={`url(#${id}_top)`}
      />
      <Path
        d="M5.5,11.8 C5.5,11.2 6.1,10.8 6.7,11.1 L15,15.9 C15.4,16.1 15.7,16.6 15.7,17.1 L15.7,26.6 C15.7,27.2 15,27.6 14.4,27.3 L6.5,22.8 C5.9,22.4 5.5,21.7 5.5,21 Z"
        fill={`url(#${id}_left)`}
      />
      <Path
        d="M26.5,11.8 C26.5,11.2 25.9,10.8 25.3,11.1 L17,15.9 C16.6,16.1 16.3,16.6 16.3,17.1 L16.3,26.6 C16.3,27.2 17,27.6 17.6,27.3 L25.5,22.8 C26.1,22.4 26.5,21.7 26.5,21 Z"
        fill={`url(#${id}_right)`}
      />
      <Circle cx="13.5" cy="9" r="1.3" fill="#FFFFFF" opacity={0.78} />
    </Svg>
  );
}

/**
 * Navbar Vault Icon:
 * - Resting (`!active`): Clean skeleton archive box with thick pure black borders (`#000000`)
 * - Pointed (`active`): Vibrant 3D claymorphic vault box with golden clasp
 */
export function NavVaultIcon({ size = 22, active = false }: NavCraftIconProps) {
  const id = useSafeSvgId('nav_vault');

  if (!active) {
    return (
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Rect
          x="5.2"
          y="6"
          width="21.6"
          height="5.8"
          rx="2.6"
          fill="none"
          stroke="#000000"
          strokeWidth="2.55"
        />
        <Path
          d="M7.2,11.8 L7.2,23 C7.2,24.7 8.5,26 10.2,26 L21.8,26 C23.5,26 24.8,24.7 24.8,23 L24.8,11.8"
          fill="none"
          stroke="#000000"
          strokeWidth="2.55"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Line
          x1="12.5"
          y1="17.2"
          x2="19.5"
          y2="17.2"
          stroke="#000000"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Defs>
        <RadialGradient id={`${id}_lid`} cx="32%" cy="28%" r="75%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="100%" stopColor="#93C5FD" />
        </RadialGradient>
        <RadialGradient id={`${id}_box`} cx="32%" cy="28%" r="75%">
          <Stop offset="0%" stopColor="#BAE6FD" />
          <Stop offset="100%" stopColor="#3B82F6" />
        </RadialGradient>
      </Defs>
      <Rect x="6" y="11" width="20" height="15.5" rx="5" fill={`url(#${id}_box)`} />
      <Rect x="4.5" y="5.5" width="23" height="7" rx="3.5" fill={`url(#${id}_lid)`} />
      <Rect x="12" y="16" width="8" height="3.4" rx="1.7" fill="#FFB020" />
      <Ellipse cx="10.5" cy="8.2" rx="3" ry="1" fill="#FFFFFF" opacity={0.78} />
    </Svg>
  );
}

/**
 * Navbar Setup Icon:
 * - Resting (`!active`): Clean wireframe sliders with thick pure black borders (`#000000`)
 * - Pointed (`active`): Vibrant 3D claymorphic pill tracks + colorful clay beads
 */
export function NavSetupIcon({ size = 22, active = false }: NavCraftIconProps) {
  if (!active) {
    return (
      <Svg width={size} height={size} viewBox="0 0 32 32">
        {/* Row 1 */}
        <Line x1="5.5" y1="9.2" x2="8.2" y2="9.2" stroke="#000000" strokeWidth="2.55" strokeLinecap="round" />
        <Circle cx="11.8" cy="9.2" r="3.4" fill="none" stroke="#000000" strokeWidth="2.55" />
        <Line x1="15.4" y1="9.2" x2="26.5" y2="9.2" stroke="#000000" strokeWidth="2.55" strokeLinecap="round" />

        {/* Row 2 */}
        <Line x1="5.5" y1="16.5" x2="16.8" y2="16.5" stroke="#000000" strokeWidth="2.55" strokeLinecap="round" />
        <Circle cx="20.4" cy="16.5" r="3.4" fill="none" stroke="#000000" strokeWidth="2.55" />
        <Line x1="24" y1="16.5" x2="26.5" y2="16.5" stroke="#000000" strokeWidth="2.55" strokeLinecap="round" />

        {/* Row 3 */}
        <Line x1="5.5" y1="23.8" x2="9.4" y2="23.8" stroke="#000000" strokeWidth="2.55" strokeLinecap="round" />
        <Circle cx="13" cy="23.8" r="3.4" fill="none" stroke="#000000" strokeWidth="2.55" />
        <Line x1="16.6" y1="23.8" x2="26.5" y2="23.8" stroke="#000000" strokeWidth="2.55" strokeLinecap="round" />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Rect x="5" y="7.8" width="22" height="3.6" rx="1.8" fill="#FFFFFF" opacity={0.88} />
      <Rect x="5" y="15.2" width="22" height="3.6" rx="1.8" fill="#FFFFFF" opacity={0.88} />
      <Rect x="5" y="22.6" width="22" height="3.6" rx="1.8" fill="#FFFFFF" opacity={0.88} />

      <Circle cx="11.5" cy="9.6" r="4" fill="#4FC3FF" />
      <Circle cx="10.5" cy="8.4" r="1.2" fill="#FFFFFF" opacity={0.78} />

      <Circle cx="20.5" cy="17" r="4" fill="#FFB020" />
      <Circle cx="19.5" cy="15.8" r="1.2" fill="#FFFFFF" opacity={0.78} />

      <Circle cx="13" cy="24.4" r="4" fill="#34D399" />
      <Circle cx="12" cy="23.2" r="1.2" fill="#FFFFFF" opacity={0.78} />
    </Svg>
  );
}
