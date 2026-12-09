import { FC, MouseEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from 'react-oidc-context';
import CachedIcon from '@mui/icons-material/Cached';
import PublicIcon from '@mui/icons-material/Public';
import { IconButton, InputAdornment, ListItemText, Menu, MenuItem, TextField, Tooltip } from '@mui/material';
import { fetchNameCultures, fetchRandomName, NameCulture, NameRace } from '../../api/npc-random-names';
import { cultureChoices, readCultureChoice, validCultureChoice, writeCultureChoice } from './name-culture-choice';

interface NameTextFieldProps {
  label: string;
  value?: string;
  required?: boolean;
  /** The race of the random names: its name (for the race mapper of rmu-api-npc-names) and its archetype. */
  race?: NameRace;
  gender: string | undefined;
  onChange: (value: string) => void;
  onError: (value: string) => void;
}

/**
 * A name with a button for a random one of the race and sex, and (workspace spec 120) a menu of the name cultures
 * the race can ask for. The menu is hidden when the API does not list them.
 */
const NameTextField: FC<NameTextFieldProps> = ({ label, value = '', required = true, race, gender, onChange, onError }) => {
  const { t } = useTranslation();
  const auth = useAuth();
  const [cultures, setCultures] = useState<NameCulture[] | undefined>(undefined);
  const [tag, setTag] = useState<string | undefined>(undefined);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const storageRace = race?.name || race?.archetype;

  useEffect(() => {
    let current = true;
    fetchNameCultures({ race, gender }, auth)
      .then((list) => {
        if (!current) return;
        setCultures(list);
        setTag(validCultureChoice(readCultureChoice(storageRace), list));
      })
      .catch(() => current && setCultures(undefined));
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [race?.name, race?.archetype, gender]);

  const cultureLabel = (choice: string) => t(`random-name-culture-${choice}`, { defaultValue: choice });

  const handleRandomNameClick = () => {
    fetchRandomName({ race, gender, tag }, auth)
      .then((name) => onChange(name))
      .catch((err) => onError(err.message));
  };

  const handleChoose = (choice: string | undefined) => {
    setTag(choice);
    writeCultureChoice(storageRace, choice);
    setMenuAnchor(null);
  };

  const defaults = new Set((cultures ?? []).filter((culture) => culture.default).map((culture) => culture.culture));

  return (
    <>
      <TextField
        label={label}
        value={value}
        onChange={(e) => onChange((e.target as HTMLInputElement).value)}
        fullWidth
        error={required && !value}
        slotProps={{
          input: {
            endAdornment: (
              <InputAdornment position="end">
                {cultures && cultures.length > 0 && (
                  <Tooltip title={t('random-name-choose-culture')}>
                    <IconButton
                      onClick={(e: MouseEvent<HTMLElement>) => setMenuAnchor(e.currentTarget)}
                      color={tag ? 'primary' : 'default'}
                      aria-label={t('random-name-choose-culture')}
                    >
                      <PublicIcon />
                    </IconButton>
                  </Tooltip>
                )}
                <Tooltip title={tag ? t('random-name-culture', { culture: cultureLabel(tag) }) : t('random-name')}>
                  <IconButton onClick={handleRandomNameClick} color="primary" aria-label={t('random-name')}>
                    <CachedIcon />
                  </IconButton>
                </Tooltip>
              </InputAdornment>
            ),
          },
        }}
      />
      <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={() => setMenuAnchor(null)}>
        <MenuItem selected={!tag} onClick={() => handleChoose(undefined)}>
          <ListItemText primary={t('random-name-race-defaults')} />
        </MenuItem>
        {cultureChoices(cultures ?? []).map((choice) => (
          <MenuItem key={choice} selected={tag === choice} onClick={() => handleChoose(choice)}>
            <ListItemText
              primary={cultureLabel(choice)}
              secondary={defaults.has(choice) ? t('random-name-race-default') : undefined}
            />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

export default NameTextField;
