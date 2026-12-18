export type OnboardingPlacement = 'top' | 'bottom' | 'auto';

export interface OnboardingStepEntity {
  attachTo: {
    element: string;
  };
  content: {
    title: string;
    description: string;
  };
  options?: {
    popper?: {
      placement?: OnboardingPlacement;
      modifiers?: Array<Record<string, unknown>>;
    };
  };
}
