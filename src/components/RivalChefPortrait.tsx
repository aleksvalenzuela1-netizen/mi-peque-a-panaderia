/**
 * @file RivalChefPortrait.tsx
 * @description Retrato animado del Maestro Panadero rival con paleta y emblema típico del país,
 * basado en el componente unificado CharacterPortrait.
 */

import React from 'react';
import { CityDuelConfig } from '../types/bakery';
import { CharacterExpression, CharacterPortrait } from './CharacterPortrait';

interface RivalChefPortraitProps {
  palette: CityDuelConfig['avatarPalette'];
  countryCode?: string;
  expression?: CharacterExpression;
  isTalking?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const RivalChefPortrait: React.FC<RivalChefPortraitProps> = ({
  palette,
  countryCode,
  expression = 'challenging',
  isTalking = false,
  size = 'lg',
}) => {
  return (
    <CharacterPortrait
      kind="rival"
      rivalPalette={palette}
      countryCode={countryCode}
      expression={expression}
      isTalking={isTalking}
      size={size}
      animateEntrance={false}
    />
  );
};
