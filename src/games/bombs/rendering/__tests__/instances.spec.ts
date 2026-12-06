// Tests des copies changeantes : des copies d'une même forme dont le nombre et la place suivent
// l'état de la partie (les bombes, puis les flammes et les blocs).
//
// Ces objets Three.js se créent et se lisent sans carte graphique : on vérifie ici les nombres
// qu'ils contiennent, pas l'image.
import { BoxGeometry, type InstancedMesh, Matrix4, MeshBasicMaterial, Vector3 } from 'three'
import { beforeEach, describe, expect, it } from 'vitest'

import { createDynamicInstances, placeInstances } from '../instances'

describe('les copies changeantes', () => {
  let instances: InstancedMesh

  beforeEach(() => {
    // Une forme et une matière quelconques, et de la place pour 4 copies.
    instances = createDynamicInstances(new BoxGeometry(1, 1, 1), new MeshBasicMaterial(), 4)
  })

  it("n'affiche aucune copie au départ", () => {
    expect(instances.count).toBe(0)
  })

  it('pose une copie par case, au bon endroit', () => {
    placeInstances(instances, [
      { x: 2, y: 3 },
      { x: 4, y: 0 },
    ])
    expect(instances.count).toBe(2)
    const matrix = new Matrix4()
    instances.getMatrixAt(0, matrix)
    // La case (2, 3) du terrain est au point (2, 0, 3) du monde.
    expect(new Vector3().setFromMatrixPosition(matrix)).toEqual(new Vector3(2, 0, 3))
  })

  it('donne à chaque copie la taille demandée', () => {
    placeInstances(instances, [{ x: 1, y: 1 }], () => 0.5)
    const matrix = new Matrix4()
    instances.getMatrixAt(0, matrix)
    expect(matrix.getMaxScaleOnAxis()).toBeCloseTo(0.5, 6)
  })

  it('retire les copies en trop quand la liste raccourcit', () => {
    placeInstances(instances, [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ])
    placeInstances(instances, [])
    expect(instances.count).toBe(0)
  })

  it('ignore ce qui dépasse sa capacité', () => {
    placeInstances(
      instances,
      Array.from({ length: 6 }, (_, x) => ({ x, y: 0 })),
    )
    expect(instances.count).toBe(4)
  })

  it("n'est jamais écartée de l'image par le tri de visibilité", () => {
    expect(instances.frustumCulled).toBe(false)
  })
})
