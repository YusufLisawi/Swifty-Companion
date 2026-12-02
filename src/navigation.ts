import { User } from './user';

// The screens and what each one receives. Profile gets the User already loaded.
export type RootStackParamList = {
  Search: undefined;
  Profile: { user: User };
};
