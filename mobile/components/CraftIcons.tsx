import React, { useId } from 'react';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
  Path,
  Rect,
  Circle,
  Polygon,
  Line,
  G,
} from 'react-native-svg';

export interface CraftIconProps {
  size?: number;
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
 * Layered origami bird + golden star crest for Maker avatar.
 */
export function MakerBadgeIcon({ size = 28 }: CraftIconProps) {
  const id = useSafeSvgId('maker');
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Defs>
        <SvgLinearGradient id={`${id}_wing`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="100%" stopColor="#DBEAFE" />
        </SvgLinearGradient>
        <SvgLinearGradient id={`${id}_body`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#4FC3FF" />
          <Stop offset="100%" stopColor="#246BFD" />
        </SvgLinearGradient>
      </Defs>
      {/* Origami Bird Back Wing */}
      <Polygon
        points="16,5 28,11 19,20"
        fill="#BAE6FD"
        stroke="#0F2238"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Origami Bird Body */}
      <Polygon
        points="6,19 19,12 24,25 11,27"
        fill={`url(#${id}_body)`}
        stroke="#0F2238"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Crisp Folded Front Wing */}
      <Polygon
        points="12,18 27,8 21,23"
        fill={`url(#${id}_wing)`}
        stroke="#0F2238"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Origami Beak */}
      <Polygon
        points="27,8 32,10 26,13"
        fill="#FFB020"
        stroke="#0F2238"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Golden Star Crest */}
      <Polygon
        points="9,7 10.3,9.6 13.2,10 11.1,12 11.6,14.8 9,13.5 6.4,14.8 6.9,12 4.8,10 7.7,9.6"
        fill="#FFFBEB"
        stroke="#0F2238"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Two-tone colorful craft scissors cutting a dashed paper trail.
 */
export function ScissorsLiftIcon({ size = 24 }: CraftIconProps) {
  const id = useSafeSvgId('scis');
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Defs>
        <SvgLinearGradient id={`${id}_blade`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#F8FAFC" />
          <Stop offset="100%" stopColor="#CBD5E1" />
        </SvgLinearGradient>
        <SvgLinearGradient id={`${id}_grip`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FF758F" />
          <Stop offset="100%" stopColor="#E11D48" />
        </SvgLinearGradient>
      </Defs>
      {/* Dashed Cut Trail */}
      <Line
        x1="21"
        y1="17"
        x2="33"
        y2="7"
        stroke="#FF5A6E"
        strokeWidth="2.2"
        strokeDasharray="3 2.5"
        strokeLinecap="round"
      />
      {/* Upper Steel Blade */}
      <Polygon
        points="14,16 30,9 20,20"
        fill={`url(#${id}_blade)`}
        stroke="#0F2238"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Lower Steel Blade */}
      <Polygon
        points="14,20 30,27 20,16"
        fill="#E2E8F0"
        stroke="#0F2238"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Top Grip Loop */}
      <Circle
        cx="9"
        cy="11.5"
        r="5.2"
        fill={`url(#${id}_grip)`}
        stroke="#0F2238"
        strokeWidth="1.6"
      />
      <Circle cx="9" cy="11.5" r="2.1" fill="#FFFFFF" />
      {/* Bottom Grip Loop */}
      <Circle
        cx="9"
        cy="24.5"
        r="5.2"
        fill="#38BDF8"
        stroke="#0F2238"
        strokeWidth="1.6"
      />
      <Circle cx="9" cy="24.5" r="2.1" fill="#FFFFFF" />
      {/* Brass Pivot Screw */}
      <Circle
        cx="17.5"
        cy="18"
        r="2.1"
        fill="#FFB020"
        stroke="#0F2238"
        strokeWidth="1.2"
      />
    </Svg>
  );
}

/**
 * Isometric 3D folded cardstock cube with 3 distinctly shaded faces + crisp crease lines.
 */
export function OrigamiCubeIcon({ size = 26 }: CraftIconProps) {
  const id = useSafeSvgId('cube');
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Defs>
        <SvgLinearGradient id={`${id}_top`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFE082" />
          <Stop offset="100%" stopColor="#FFB020" />
        </SvgLinearGradient>
        <SvgLinearGradient id={`${id}_left`} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#4FC3FF" />
          <Stop offset="100%" stopColor="#246BFD" />
        </SvgLinearGradient>
        <SvgLinearGradient id={`${id}_right`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#A5F3FC" />
          <Stop offset="100%" stopColor="#38BDF8" />
        </SvgLinearGradient>
      </Defs>
      {/* Top Diamond Face */}
      <Polygon
        points="18,4 31,11.2 18,18.4 5,11.2"
        fill={`url(#${id}_top)`}
        stroke="#0F2238"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Left Shaded Face */}
      <Polygon
        points="5,11.2 18,18.4 18,32 5,24.8"
        fill={`url(#${id}_left)`}
        stroke="#0F2238"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Right Shaded Face */}
      <Polygon
        points="31,11.2 31,24.8 18,32 18,18.4"
        fill={`url(#${id}_right)`}
        stroke="#0F2238"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Crisp White Paper Fold Creases */}
      <Line
        x1="18"
        y1="18.4"
        x2="18"
        y2="30.8"
        stroke="#FFFFFF"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity={0.85}
      />
      <Line
        x1="6.3"
        y1="11.9"
        x2="18"
        y2="18.4"
        stroke="#FFFFFF"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity={0.9}
      />
      <Line
        x1="29.7"
        y1="11.9"
        x2="18"
        y2="18.4"
        stroke="#FFFFFF"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity={0.9}
      />
    </Svg>
  );
}

/**
 * Multi-stop gradient flame with golden core, orange mid-layer, and coral glow.
 */
export function StreakFlameIcon({ size = 20 }: CraftIconProps) {
  const id = useSafeSvgId('flame');
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Defs>
        <SvgLinearGradient id={`${id}_outer`} x1="50%" y1="0%" x2="50%" y2="100%">
          <Stop offset="0%" stopColor="#FF9E2C" />
          <Stop offset="55%" stopColor="#FF5A6E" />
          <Stop offset="100%" stopColor="#E11D48" />
        </SvgLinearGradient>
        <SvgLinearGradient id={`${id}_core`} x1="50%" y1="0%" x2="50%" y2="100%">
          <Stop offset="0%" stopColor="#FEF08A" />
          <Stop offset="100%" stopColor="#FFB020" />
        </SvgLinearGradient>
      </Defs>
      {/* Outer Coral-Orange Flame */}
      <Path
        d="M18.5,3 C21.5,9.5 28,12.8 28,21 C28,27.5 23.4,32.5 18,32.5 C12.4,32.5 8,27.6 8,21.4 C8,15.5 11.4,12.2 13,10.5 C13.5,14 15.2,15.2 16.5,14.5 C15.4,9.8 16.5,6.2 18.5,3 Z"
        fill={`url(#${id}_outer)`}
        stroke="#0F2238"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Warm Yellow Inner Core */}
      <Path
        d="M18,15.5 C20.4,19 22.8,21 22.8,24.6 C22.8,27.8 20.7,30 18,30 C15.3,30 13.2,27.8 13.2,24.6 C13.2,21.5 15.6,18.4 18,15.5 Z"
        fill={`url(#${id}_core)`}
      />
    </Svg>
  );
}

/**
 * Stylized mini printer outputting a folded blueprint paper sheet with cut & fold lines.
 */
export function PrintSheetIcon({ size = 26 }: CraftIconProps) {
  const id = useSafeSvgId('print');
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Defs>
        <SvgLinearGradient id={`${id}_body`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#34D399" />
          <Stop offset="100%" stopColor="#059669" />
        </SvgLinearGradient>
      </Defs>
      {/* Top Paper Tray */}
      <Rect
        x="10"
        y="4"
        width="16"
        height="9"
        rx="2"
        fill="#FFFFFF"
        stroke="#0F2238"
        strokeWidth="1.5"
      />
      {/* Printer Body */}
      <Rect
        x="4.5"
        y="11"
        width="27"
        height="13.5"
        rx="4.5"
        fill={`url(#${id}_body)`}
        stroke="#0F2238"
        strokeWidth="1.6"
      />
      {/* Output Blueprint Sheet */}
      <Rect
        x="9.5"
        y="19.5"
        width="17"
        height="12.5"
        rx="2"
        fill="#FFFFFF"
        stroke="#0F2238"
        strokeWidth="1.5"
      />
      {/* Red Cut Mark + Blue Fold Mark on Sheet */}
      <Polygon
        points="14.5,22.5 19.5,27.5 14.5,29.5"
        fill="#FFE4E6"
        stroke="#FF5A6E"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <Line
        x1="21.5"
        y1="23"
        x2="21.5"
        y2="29"
        stroke="#246BFD"
        strokeWidth="1.4"
        strokeDasharray="2 1.5"
        strokeLinecap="round"
      />
      {/* Status LED */}
      <Circle cx="26.5" cy="15.2" r="1.7" fill="#FEF08A" />
    </Svg>
  );
}

/**
 * Golden 3D papercraft trophy illustration.
 */
export function TrophyCraftIcon({ size = 26 }: CraftIconProps) {
  const id = useSafeSvgId('trophy');
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Defs>
        <SvgLinearGradient id={`${id}_gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFE082" />
          <Stop offset="100%" stopColor="#FF8C00" />
        </SvgLinearGradient>
      </Defs>
      {/* Cup Handles */}
      <Path
        d="M10,8 L5.5,8 C4.5,8 4.2,14 9.8,15.8"
        fill="none"
        stroke="#0F2238"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <Path
        d="M26,8 L30.5,8 C31.5,8 31.8,14 26.2,15.8"
        fill="none"
        stroke="#0F2238"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Cup Body */}
      <Path
        d="M9.5,6 L26.5,6 L25,17 C24.4,21 21.5,23.2 18,23.2 C14.5,23.2 11.6,21 11,17 Z"
        fill={`url(#${id}_gold)`}
        stroke="#0F2238"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Stem & Pedestal */}
      <Rect
        x="15.5"
        y="23.2"
        width="5"
        height="4.5"
        fill="#FFB020"
        stroke="#0F2238"
        strokeWidth="1.5"
      />
      <Rect
        x="10.5"
        y="27.5"
        width="15"
        height="4.5"
        rx="2"
        fill="#1E3A5F"
        stroke="#0F2238"
        strokeWidth="1.5"
      />
      {/* Star Crest */}
      <Polygon
        points="18,9.5 19.3,12.2 22.2,12.6 20.1,14.6 20.6,17.4 18,16.1 15.4,17.4 15.9,14.6 13.8,12.6 16.7,12.2"
        fill="#FFFFFF"
      />
    </Svg>
  );
}

/**
 * Sky-blue & gold paper rosette ribbon badge.
 */
export function RibbonBadgeIcon({ size = 26 }: CraftIconProps) {
  const id = useSafeSvgId('ribbon');
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Defs>
        <SvgLinearGradient id={`${id}_med`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#60A5FA" />
          <Stop offset="100%" stopColor="#246BFD" />
        </SvgLinearGradient>
      </Defs>
      {/* Trailing Ribbons */}
      <Polygon
        points="13,21 9.5,32 14.5,29.5 17.5,32 17.5,21"
        fill="#FF5A6E"
        stroke="#0F2238"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <Polygon
        points="23,21 26.5,32 21.5,29.5 18.5,32 18.5,21"
        fill="#FF8C00"
        stroke="#0F2238"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Rosette Medallion */}
      <Circle
        cx="18"
        cy="14.5"
        r="9.8"
        fill={`url(#${id}_med)`}
        stroke="#0F2238"
        strokeWidth="1.6"
      />
      <Circle cx="18" cy="14.5" r="5.6" fill="#FEF9C3" />
      <Path
        d="M15.4,14.5 L17.3,16.4 L21,12.6"
        fill="none"
        stroke="#0F2238"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Layered colorful viewfinder camera illustration.
 */
export function CameraLensIcon({ size = 26 }: CraftIconProps) {
  const id = useSafeSvgId('cam');
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Defs>
        <SvgLinearGradient id={`${id}_body`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#4FC3FF" />
          <Stop offset="100%" stopColor="#246BFD" />
        </SvgLinearGradient>
        <SvgLinearGradient id={`${id}_lens`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#38BDF8" />
          <Stop offset="100%" stopColor="#0F172A" />
        </SvgLinearGradient>
      </Defs>
      {/* Top Viewfinder Cap */}
      <Path
        d="M12.5,7 L23.5,7 L25.5,10.5 L10.5,10.5 Z"
        fill="#FFB020"
        stroke="#0F2238"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Camera Body */}
      <Rect
        x="4.5"
        y="10.5"
        width="27"
        height="19.5"
        rx="5.5"
        fill={`url(#${id}_body)`}
        stroke="#0F2238"
        strokeWidth="1.6"
      />
      {/* Outer Lens Ring */}
      <Circle
        cx="18"
        cy="20.2"
        r="6.8"
        fill="#FFFFFF"
        stroke="#0F2238"
        strokeWidth="1.5"
      />
      {/* Glass Aperture */}
      <Circle cx="18" cy="20.2" r="4.4" fill={`url(#${id}_lens)`} />
      <Circle cx="16.4" cy="18.6" r="1.4" fill="#FFFFFF" opacity={0.85} />
      {/* Flash Accent */}
      <Circle cx="27" cy="14.5" r="1.6" fill="#FEF08A" />
    </Svg>
  );
}

/**
 * Multi-layered studio server node illustration for Home header status pill.
 */
export function ServerNodeIcon({ size = 21 }: CraftIconProps) {
  const id = useSafeSvgId('srv');
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Defs>
        <SvgLinearGradient id={`${id}_rack`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#E0F2FE" />
          <Stop offset="100%" stopColor="#93C5FD" />
        </SvgLinearGradient>
      </Defs>
      <Rect
        x="5.5"
        y="6.5"
        width="25"
        height="10"
        rx="3.2"
        fill={`url(#${id}_rack)`}
        stroke="#0F2238"
        strokeWidth="1.7"
      />
      <Circle cx="10.5" cy="11.5" r="1.7" fill="#246BFD" />
      <Line
        x1="15.5"
        y1="11.5"
        x2="26"
        y2="11.5"
        stroke="#0F2238"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <Rect
        x="5.5"
        y="19.5"
        width="25"
        height="10"
        rx="3.2"
        fill="#FFFFFF"
        stroke="#0F2238"
        strokeWidth="1.7"
      />
      <Circle cx="10.5" cy="24.5" r="1.7" fill="#10B981" />
      <Line
        x1="15.5"
        y1="24.5"
        x2="26"
        y2="24.5"
        stroke="#0F2238"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/**
 * Duotone layered Home navbar illustration.
 */
export function NavHomeIcon({ size = 21, active = false }: NavCraftIconProps) {
  const fillColor = active ? '#4FC3FF' : '#CBD5E1';
  const strokeColor = active ? '#FFFFFF' : '#475569';
  const roofFill = active ? '#FFB020' : '#E2E8F0';
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Path
        d="M5.5,12.5 L14,5 L22.5,12.5 L22.5,22.5 C22.5,23.3 21.8,24 21,24 L7,24 C6.2,24 5.5,23.3 5.5,22.5 Z"
        fill={fillColor}
        fillOpacity={active ? 0.36 : 0.45}
      />
      <Polygon points="4,13 14,4.2 24,13 21.5,13 14,6.4 6.5,13" fill={roofFill} opacity={active ? 0.92 : 0.6} />
      <Path
        d="M4.5,12.8 L14,4.5 L23.5,12.8"
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M6.8,11.8 L6.8,22 C6.8,22.8 7.5,23.5 8.3,23.5 L19.7,23.5 C20.5,23.5 21.2,22.8 21.2,22 L21.2,11.8"
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect
        x="11.5"
        y="15.5"
        width="5"
        height="8"
        rx="1.5"
        fill={active ? '#FFFFFF' : '#94A3B8'}
        fillOpacity={active ? 0.92 : 0.35}
        stroke={strokeColor}
        strokeWidth="1.6"
      />
    </Svg>
  );
}

/**
 * Duotone layered Packs (3D parcel + paper ribbon) navbar illustration.
 */
export function NavPacksIcon({ size = 21, active = false }: NavCraftIconProps) {
  const strokeColor = active ? '#FFFFFF' : '#475569';
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Polygon
        points="14,3.8 23.5,9 14,14.2 4.5,9"
        fill={active ? '#FFE082' : '#E2E8F0'}
        fillOpacity={active ? 0.92 : 0.7}
      />
      <Polygon
        points="4.5,9 14,14.2 14,24.2 4.5,19"
        fill={active ? '#4FC3FF' : '#CBD5E1'}
        fillOpacity={active ? 0.55 : 0.5}
      />
      <Polygon
        points="23.5,9 23.5,19 14,24.2 14,14.2"
        fill={active ? '#60A5FA' : '#94A3B8'}
        fillOpacity={active ? 0.45 : 0.35}
      />
      <Polygon
        points="14,3.8 23.5,9 23.5,19 14,24.2 4.5,19 4.5,9"
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.0"
        strokeLinejoin="round"
      />
      <Line x1="4.8" y1="9.1" x2="14" y2="14.2" stroke={strokeColor} strokeWidth="1.9" />
      <Line x1="23.2" y1="9.1" x2="14" y2="14.2" stroke={strokeColor} strokeWidth="1.9" />
      <Line x1="14" y1="14.2" x2="14" y2="23.8" stroke={strokeColor} strokeWidth="1.9" />
      <Line
        x1="9.5"
        y1="6.3"
        x2="18.6"
        y2="11.5"
        stroke={active ? '#FF5A6E' : '#64748B'}
        strokeWidth="2.0"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/**
 * Duotone layered Vault (craft drawer box) navbar illustration.
 */
export function NavVaultIcon({ size = 21, active = false }: NavCraftIconProps) {
  const strokeColor = active ? '#FFFFFF' : '#475569';
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Rect
        x="4"
        y="5"
        width="20"
        height="5.2"
        rx="2"
        fill={active ? '#4FC3FF' : '#CBD5E1'}
        fillOpacity={active ? 0.78 : 0.6}
        stroke={strokeColor}
        strokeWidth="1.9"
      />
      <Rect
        x="5.5"
        y="10.2"
        width="17"
        height="13.3"
        rx="2.4"
        fill={active ? '#93C5FD' : '#E2E8F0'}
        fillOpacity={active ? 0.42 : 0.45}
        stroke={strokeColor}
        strokeWidth="1.9"
      />
      <Rect
        x="10.5"
        y="14.2"
        width="7"
        height="2.8"
        rx="1.4"
        fill={active ? '#FFB020' : '#94A3B8'}
      />
    </Svg>
  );
}

/**
 * Duotone layered Setup (studio sliders) navbar illustration.
 */
export function NavSetupIcon({ size = 21, active = false }: NavCraftIconProps) {
  const strokeColor = active ? '#FFFFFF' : '#475569';
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Line x1="5" y1="8.5" x2="23" y2="8.5" stroke={strokeColor} strokeWidth="2.1" strokeLinecap="round" />
      <Circle
        cx="10.5"
        cy="8.5"
        r="3.2"
        fill={active ? '#4FC3FF' : '#CBD5E1'}
        stroke={strokeColor}
        strokeWidth="1.9"
      />
      <Line x1="5" y1="15.5" x2="23" y2="15.5" stroke={strokeColor} strokeWidth="2.1" strokeLinecap="round" />
      <Circle
        cx="18.2"
        cy="15.5"
        r="3.2"
        fill={active ? '#FFB020' : '#CBD5E1'}
        stroke={strokeColor}
        strokeWidth="1.9"
      />
      <Line x1="5" y1="22.5" x2="23" y2="22.5" stroke={strokeColor} strokeWidth="2.1" strokeLinecap="round" />
      <Circle
        cx="12"
        cy="22.5"
        r="3.2"
        fill={active ? '#34D399' : '#CBD5E1'}
        stroke={strokeColor}
        strokeWidth="1.9"
      />
    </Svg>
  );
}
