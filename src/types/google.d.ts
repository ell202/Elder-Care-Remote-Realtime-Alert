
interface GoogleUser {
  id: string;
  email: string;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
}

interface CredentialResponse {
  credential: string;
  select_by: string;
}

interface GoogleButton {
  type?: 'standard' | 'icon';
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  logo_alignment?: 'left' | 'center';
  width?: number;
  locale?: string;
}

interface GoogleIdentity {
  accounts: {
    id: {
      initialize: (config: {
        client_id: string;
        callback: (response: CredentialResponse) => void;
        auto_select?: boolean;
        cancel_on_tap_outside?: boolean;
      }) => void;
      prompt: (momentListener?: (notification: {
        isNotDisplayed: () => boolean;
        isSkippedMoment: () => boolean;
        isDismissedMoment: () => boolean;
        getNotDisplayedReason: () => string;
        getSkippedReason: () => string;
        getDismissedReason: () => string;
      }) => void) => void;
      renderButton: (
        parent: HTMLElement,
        options?: GoogleButton
      ) => void;
    };
  };
}

// Extend the Window interface to include the Google Identity Services
declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

export {};
