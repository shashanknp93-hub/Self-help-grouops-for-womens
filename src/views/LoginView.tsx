import React, { useState } from 'react';
import { LoginSelectionView } from './LoginSelectionView';
import { AdminLoginView } from './AdminLoginView';
import { MemberLoginView } from './MemberLoginView';
import { SHGSetupView } from './SHGSetupView';

export type LoginPortalType = 'selection' | 'admin' | 'member' | 'setup';

export const LoginView: React.FC = () => {
  const [currentPortal, setCurrentPortal] = useState<LoginPortalType>('selection');

  if (currentPortal === 'admin') {
    return (
      <AdminLoginView
        onBackToSelection={() => setCurrentPortal('selection')}
        onSwitchToMember={() => setCurrentPortal('member')}
        onSelectSetup={() => setCurrentPortal('setup')}
      />
    );
  }

  if (currentPortal === 'member') {
    return (
      <MemberLoginView
        onBackToSelection={() => setCurrentPortal('selection')}
        onSwitchToAdmin={() => setCurrentPortal('admin')}
        onSelectSetup={() => setCurrentPortal('setup')}
      />
    );
  }

  if (currentPortal === 'setup') {
    return (
      <SHGSetupView
        onBackToSelection={() => setCurrentPortal('selection')}
        onSwitchToAdminLogin={() => setCurrentPortal('admin')}
      />
    );
  }

  return (
    <LoginSelectionView
      onSelectAdmin={() => setCurrentPortal('admin')}
      onSelectMember={() => setCurrentPortal('member')}
      onSelectSetup={() => setCurrentPortal('setup')}
    />
  );
};
