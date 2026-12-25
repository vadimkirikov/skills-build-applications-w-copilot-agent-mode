import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || !mongoose.Types.ObjectId.isValid(userId)
    || !mongoose.Types.ObjectId.isValid(teamId)
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id').lean(),
    Team.findById(teamId).select('_id').lean(),
  ]);

  if (!user || !team) {
    throw Object.assign(new Error('User or team not found'), { status: 404 });
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const { name, mascot, members = [] } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };

  if (
    typeof name !== 'string'
    || name.trim().length === 0
    || typeof mascot !== 'string'
    || mascot.trim().length === 0
  ) {
    throw Object.assign(new Error('Team name and mascot are required'), { status: 400 });
  }

  if (!Array.isArray(members)) {
    throw Object.assign(new Error('Team members must be an array'), { status: 400 });
  }

  const memberIds = members as unknown[];
  if (memberIds.some((memberId) => typeof memberId !== 'string' || !mongoose.Types.ObjectId.isValid(memberId))) {
    throw Object.assign(new Error('Invalid team member ID'), { status: 400 });
  }

  const existingMembers = await User.find({
    _id: { $in: memberIds },
  }).select('_id').lean();

  if (existingMembers.length !== memberIds.length) {
    throw Object.assign(new Error('Team member not found'), { status: 404 });
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const activities = await Activity.find().lean();

  const totals = new Map<string, number>();
  for (const activity of activities) {
    const teamId = activity.team?.toString();
    if (!teamId) continue;
    totals.set(teamId, (totals.get(teamId) ?? 0) + activity.points);
  }

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totals.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  if (typeof userEmail !== 'string' || userEmail.trim().length === 0) {
    throw Object.assign(new Error('Invalid user email'), { status: 400 });
  }

  const user = await User.findOne({ email: userEmail.trim() }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .lean();
  const activityTypes = recentActivities.map((activity) => activity.type.toLowerCase());

  const focusHints = new Set<string>();
  if (typeof user.fitnessGoal === 'string' && user.fitnessGoal.trim()) {
    focusHints.add(user.fitnessGoal.trim().toLowerCase());
  }
  for (const type of activityTypes) {
    if (type === 'run' || type === 'walk' || type === 'cycle') {
      focusHints.add('endurance');
    }
    if (type === 'strength') {
      focusHints.add('strength');
    }
  }

  const workouts = await Workout.find().lean();
  const ranked = workouts
    .map((workout) => {
      const focus = workout.focus.toLowerCase();
      const recentType = activityTypes.find((type) => type === focus);
      const score = focusHints.has(focus) ? 2 : 0;
      const reasonParts = [
        recentType ? `Recent ${recentType} activity` : null,
        typeof user.fitnessGoal === 'string' ? `matches your ${user.fitnessGoal} goal` : null,
      ].filter((part): part is string => part !== null);
      return {
        workout,
        score,
        reason: reasonParts.length > 0
          ? `${reasonParts.join(' and ')}.`
          : 'Matches your recent activity pattern.',
      };
    })
    .sort((left, right) => right.score - left.score)
    .map(({ workout, reason }) => ({
      ...workout,
      reason,
    }));

  return ranked;
}

export { User };
