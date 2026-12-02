import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';

import { ApiService } from './src/api';
import { RootStackParamList } from './src/navigation';
import ProfileScreen from './src/ProfileScreen';
import SearchScreen from './src/SearchScreen';
import { colors } from './src/ui';

// The keys come from the .env file (never pushed to git).
// Expo puts EXPO_PUBLIC_ variables into the app when it builds.
const uid = process.env.EXPO_PUBLIC_API_UID ?? '';
const secret = process.env.EXPO_PUBLIC_API_SECRET ?? '';

// One shared ApiService = one shared token for the whole app.
const api = new ApiService(uid, secret);

const Stack = createNativeStackNavigator<RootStackParamList>();

// 2 screens in a stack: Search -> Profile.
export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="Search" options={{ headerShown: false }}>
          {(screenProps) => <SearchScreen {...screenProps} api={api} />}
        </Stack.Screen>
        <Stack.Screen
          name="Profile"
          options={{ title: '', headerBackTitle: 'Search' }}
        >
          {(screenProps) => <ProfileScreen {...screenProps} api={api} />}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}
