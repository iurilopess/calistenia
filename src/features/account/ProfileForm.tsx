import { useState, type FormEvent } from 'react';
import { Equipment } from '../../domain/schemas/exercise.ts';
import { Profile } from '../../domain/schemas/profile.ts';
import { describeRest, equipmentNames, restOptions } from './profile-options.ts';

interface ProfileFormProps {
  initial: Profile | null;
  onSave: (profile: Profile) => void;
  onCancel?: () => void;
}

export function ProfileForm({ initial, onSave, onCancel }: ProfileFormProps) {
  const [error, setError] = useState('');
  const rest = initial?.defaultRestSeconds ?? 90;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = Profile.safeParse({
      displayName: data.get('displayName'),
      equipment: data.getAll('equipment'),
      defaultRestSeconds: Number(data.get('defaultRestSeconds')),
    });
    if (parsed.success) {
      onSave(parsed.data);
      return;
    }
    const field = parsed.error.issues[0]?.path[0];
    setError(field === 'equipment' ? 'Escolha pelo menos um lugar para treinar.' : 'Informe um nome de até 40 caracteres.');
  };

  return (
    <form className="form" onSubmit={submit}>
      <label>
        Como quer ser chamado
        <input id="displayName" name="displayName" autoComplete="given-name" maxLength={40} defaultValue={initial?.displayName} required />
      </label>
      <fieldset>
        <legend>Onde você treina</legend>
        {Equipment.options.map((item) => (
          <label key={item} className="check">
            <input
              type="checkbox"
              id={`equipment-${item}`}
              name="equipment"
              value={item}
              defaultChecked={initial?.equipment.includes(item) ?? false}
            />
            {equipmentNames[item]}
          </label>
        ))}
      </fieldset>
      <label>
        Descanso padrão entre séries
        <select id="defaultRestSeconds" name="defaultRestSeconds" defaultValue={rest}>
          {restOptions(rest).map((seconds) => (
            <option key={seconds} value={seconds}>
              {describeRest(seconds)}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button type="submit" className="primary">
        Salvar perfil
      </button>
      {onCancel && (
        <button type="button" className="link" onClick={onCancel}>
          Cancelar
        </button>
      )}
    </form>
  );
}
