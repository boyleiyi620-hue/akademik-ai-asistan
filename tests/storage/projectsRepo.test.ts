import { describe, it, expect } from 'vitest';
import { putProject, getProject, listProjects, deleteProject } from '../../src/storage/projectsRepo';
import type { Project } from '../../src/types';

function p(id: string): Project {
  return {
    id, name: 'P', topic: 'T', language: 'tr', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    selectedSourceIds: [], sources: [], status: 'idle',
  };
}

describe('projectsRepo', () => {
  it('saves and loads a project', async () => {
    await putProject(p('p1'));
    const got = await getProject('p1');
    expect(got?.id).toBe('p1');
  });

  it('lists and deletes', async () => {
    await putProject(p('p2'));
    const list = await listProjects();
    expect(list.find(x => x.id === 'p2')).toBeTruthy();
    await deleteProject('p2');
    expect(await getProject('p2')).toBeUndefined();
  });
});
