import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ApiService } from './api';
import { RootStackParamList } from './navigation';
import { Avatar, Bar, Card, colors, Pill, Row, space, Stat, Txt } from './ui';
import { Project, Skill, User } from './user';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'> & {
  api: ApiService;
};

// View 2: picture, details, level, skills and finished projects of one student.

export default function ProfileScreen({ route, api }: Props) {
  const user = route.params.user;
  const { width } = useWindowDimensions();

  // Phones: one column. Tablets and landscape: two columns.
  if (width < 700) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.column}>
        <Header user={user} api={api} />
        <Stats user={user} />
        <DetailsCard user={user} />
        <SkillsCard skills={user.skills} />
        <ProjectsCard projects={user.projects} />
      </ScrollView>
    );
  }
  return (
    <View style={[styles.screen, styles.twoColumns]}>
      <ScrollView style={{ flex: 2 }} contentContainerStyle={styles.column}>
        <Header user={user} api={api} />
        <Stats user={user} />
        <DetailsCard user={user} />
      </ScrollView>
      <ScrollView style={{ flex: 3 }} contentContainerStyle={styles.column}>
        <SkillsCard skills={user.skills} />
        <ProjectsCard projects={user.projects} />
      </ScrollView>
    </View>
  );
}

function Header({ user, api }: { user: User; api: ApiService }) {
  // level 14.15 -> "Level 14" and 15% to the next level.
  const levelTimes100 = Math.round(user.level * 100);
  const levelNumber = Math.floor(levelTimes100 / 100);
  const levelPercent = levelTimes100 % 100;

  return (
    <View style={styles.header}>
      <Avatar
        uri={user.imageUrl}
        name={user.fullName}
        headers={api.imageHeaders(user.imageUrl)}
        size={104}
      />
      <Txt variant="title" style={styles.name}>
        {user.fullName}
      </Txt>
      <Txt variant="muted">
        @{user.login} · {user.cursusName}
      </Txt>

      <Card style={styles.levelCard}>
        <View style={styles.levelHead}>
          <Txt variant="label">Level {levelNumber}</Txt>
          <Txt variant="caption">{levelPercent}% to level {levelNumber + 1}</Txt>
        </View>
        <Bar percent={levelPercent} height={8} />
      </Card>
    </View>
  );
}

// The 2 numbers at the top: wallet and evaluation points.
function Stats({ user }: { user: User }) {
  return (
    <View style={styles.stats}>
      <Stat label="Wallet" value={user.wallet + ' ₳'} />
      <Stat label="Eval points" value={String(user.correctionPoints)} />
    </View>
  );
}

function DetailsCard({ user }: { user: User }) {
  return (
    <Card title="Details">
      <Row label="Email" value={user.email} />
      <Row label="Mobile" value={user.phone} />
      <Row label="Location" value={user.location} last />
    </Card>
  );
}

function SkillsCard({ skills }: { skills: Skill[] }) {
  return (
    <Card title="Skills" right={String(skills.length)}>
      {skills.length === 0 && <Txt variant="muted">No skills yet.</Txt>}
      {skills.map((skill, i) => (
        <View key={skill.name + i} style={styles.skill}>
          <View style={styles.skillHead}>
            <Txt style={styles.flex} numberOfLines={1}>
              {skill.name}
            </Txt>
            <Txt variant="caption">
              lvl {skill.level.toFixed(2)} · {skill.percentage.toFixed(1)}%
            </Txt>
          </View>
          <Bar percent={skill.percentage} />
        </View>
      ))}
    </Card>
  );
}

// Green pill = passed, red pill = failed.
function ProjectsCard({ projects }: { projects: Project[] }) {
  return (
    <Card title="Projects" right={String(projects.length)}>
      {projects.length === 0 && <Txt variant="muted">No finished projects yet.</Txt>}
      {projects.map((project, i) => (
        <Row
          key={project.name + i}
          label={project.name}
          last={i === projects.length - 1}
          right={
            <Pill
              text={project.finalMark === null ? '-' : String(project.finalMark)}
              tone={project.validated ? 'good' : 'bad'}
            />
          }
        />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  twoColumns: { flexDirection: 'row' },
  column: { padding: space.lg, paddingBottom: space.xxl },
  header: { alignItems: 'center', marginBottom: space.md },
  name: { marginTop: space.md, textAlign: 'center' },
  levelCard: { alignSelf: 'stretch', marginTop: space.xl, marginBottom: 0 },
  levelHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: space.sm,
  },
  stats: { flexDirection: 'row', gap: space.md, marginBottom: space.md },
  skill: { paddingVertical: space.sm, gap: space.sm },
  skillHead: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  flex: { flex: 1 },
});
