export interface RepoConfig {
  id: string;
  label: string;
  path: string;
  bitbucketBase: string;
  defaultBranch: string;
}

export const REPOS: RepoConfig[] = [
  {
    id: "cib-backend",
    label: "Backend",
    path: "/Users/niawjunior/desktop/lightwork/cib-backend",
    bitbucketBase: "https://bitbucket.org/IIRPA/cib-backend",
    defaultBranch: "dev",
  },
  {
    id: "cib-lightwork-frontend",
    label: "Frontend",
    path: "/Users/niawjunior/desktop/lightwork/cib-lightwork-frontend",
    bitbucketBase: "https://bitbucket.org/IIRPA/cib-lightwork-frontend",
    defaultBranch: "develop",
  },
];

export function getRepoById(id: string): RepoConfig {
  return REPOS.find((r) => r.id === id) || REPOS[0];
}
