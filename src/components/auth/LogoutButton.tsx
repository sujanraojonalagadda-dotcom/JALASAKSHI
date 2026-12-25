import { LogOut } from 'lucide-react';
import type { TranslationDictionary } from '../../config/translations';
import { Button, type ButtonSize, type ButtonVariant } from '../ui/Button';

export interface LogoutButtonProps {
  onRequestLogout: () => void;
  t: TranslationDictionary;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function LogoutButton({
  onRequestLogout,
  t,
  variant = 'outline',
  size = 'sm',
  className = '',
}: LogoutButtonProps) {
  return (
    <Button
      variant={variant}
      size={size}
      onClick={onRequestLogout}
      className={className}
      leftIcon={<LogOut className="h-3.5 w-3.5" aria-hidden="true" />}
    >
      {t.logoutDialog.confirm}
    </Button>
  );
}
