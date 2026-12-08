import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Trait, useTraitName as useTranslatedName } from '@labcabrera-rmu/rmu-react-shared-lib';
import { toRoman } from '../../../services/roman-number-service';
import { TraitBlockReason } from './trait-rules';

export const useTraitName = () => {
  const translatedName = useTranslatedName();
  return useCallback((trait: Trait) => translatedName(trait.id, trait.name), [translatedName]);
};

export const useReasonText = () => {
  const { t } = useTranslation();
  return (reason: TraitBlockReason) => {
    const params = { ...reason.params };
    if (typeof params.tier === 'number') params.tier = toRoman(params.tier);
    return t(reason.key, params);
  };
};
