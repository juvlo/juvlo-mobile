import {useLocalSearchParams} from 'expo-router';
import FriendProfileScreen from '../src/screens/FriendProfileScreen';

export default function FriendProfile() {
  const {profileId, friendshipId} = useLocalSearchParams<{profileId: string; friendshipId: string}>();
  return (
    <FriendProfileScreen
      profileId={Number(profileId)}
      friendshipId={Number(friendshipId)}
    />
  );
}
