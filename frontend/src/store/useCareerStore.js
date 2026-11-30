import { create } from 'zustand';

const loadInitialCareerData = () => {
  try {
    const savedDNA = localStorage.getItem('nav_career_dna');
    const savedProfile = localStorage.getItem('nav_career_profile');
    const savedRole = localStorage.getItem('nav_target_role');

    return {
      dna: savedDNA ? JSON.parse(savedDNA) : null,
      profile: savedProfile ? JSON.parse(savedProfile) : null,
      targetRole: savedRole || '',
    };
  } catch (e) {
    return { dna: null, profile: null, targetRole: '' };
  }
};

const initial = loadInitialCareerData();

export const useCareerStore = create((set) => ({
  profile: initial.profile,
  careerDNA: initial.dna,
  resumeAnalysis: null,
  skillGap: null,
  roadmap: null,
  latestInterview: null,
  targetRole: initial.targetRole || initial.dna?.career_direction || 'Software Engineer',

  setProfile: (profile) => {
    localStorage.setItem('nav_career_profile', JSON.stringify(profile));
    set({ profile });
  },

  setTargetRole: (role) => {
    localStorage.setItem('nav_target_role', role);
    set({ targetRole: role });
  },

  setCareerDNA: (dna) => {
    localStorage.setItem('nav_career_dna', JSON.stringify(dna));
    set({
      careerDNA: dna,
      targetRole: dna.career_direction || dna.recommended_roles?.[0] || 'Software Engineer',
    });
  },

  setResumeAnalysis: (resume) => set({ resumeAnalysis: resume }),
  setSkillGap: (gap) => set({ skillGap: gap }),
  setRoadmap: (roadmap) => set({ roadmap }),
  setLatestInterview: (interview) => set({ latestInterview: interview }),

  togglePhaseCompletion: (phaseId) => set((state) => {
    if (!state.roadmap) return state;
    const updatedPhases = state.roadmap.phases.map(p => 
      p.id === phaseId ? { ...p, is_completed: !p.is_completed } : p
    );
    const completedCount = updatedPhases.filter(p => p.is_completed).length;
    const progress = Math.round((completedCount / updatedPhases.length) * 100);
    return {
      roadmap: {
        ...state.roadmap,
        progress_percentage: progress,
        phases: updatedPhases
      }
    };
  }),

  clearCareerData: () => {
    localStorage.removeItem('nav_career_dna');
    localStorage.removeItem('nav_career_profile');
    localStorage.removeItem('nav_target_role');
    set({
      profile: null,
      careerDNA: null,
      resumeAnalysis: null,
      skillGap: null,
      roadmap: null,
      latestInterview: null,
      targetRole: 'Software Engineer'
    });
  }
}));
