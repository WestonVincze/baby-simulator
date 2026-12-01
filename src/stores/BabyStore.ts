import { writable, get } from "svelte/store";
import { type ToyState, type ToyAttribute, type BabyData, type ToyAttributes, type AttributeCategory } from "$types";
import { getEnjoyment } from "$ai/enjoyment";
import { calculateDistance, constrainPositionToPlayMat, getCategoryByToyAttribute, getRandomAttribute, lerp } from "$helpers";
import { BABY_HEIGHT, BABY_WIDTH } from "$constants";
import { moveTo } from "$utils/Movement";
import { playMatStore } from "./PlayMatStore";

export const BOREDOM_TUNING = {
  /** Aversion gained while holding a toy, for an attribute at value 1 */
  aversionRate: 0.1,
  /** Liked attributes build aversion this many times slower (×preference) */
  preferredAversionRate: 0.2,
  /** "Other" traits (smoothness, symmetry…) are on almost every toy, so they wear out this many times slower */
  otherAversionRate: 0.5,
  /** Aversion lost for attributes baby isn't playing with */
  aversionRecoveryRate: 0.05,
  /** Boredom lost per unit of enjoyment (enjoyment can be negative) */
  boredomReliefRate: 0.03,
  /** Boredom gained while baby holds nothing (including while crawling to a toy) */
  noToyBoredomRate: 0.03,
};

const addAversion = (aversions: ToyAttributes, attribute: ToyAttribute, amount: number, category: AttributeCategory) => {
  const current = aversions[attribute]?.value ?? 0;
  aversions[attribute] = { value: Math.min(current + amount, 1), category };
}

const setInitialState = (): BabyData => {
  return {
    state: "IDLE",
    position: { x: -1, y: -1 },
    boredom: 0,
    currentToy: null,
    aversions: {},
    preferences: {}
  }
}

const createBabyStore = () => {
  const { subscribe, update, set } = writable<BabyData>(setInitialState());

  playMatStore.subscribe(({ logicalHeight, logicalWidth }) => {
    update(state => {
      if (state.position.x === -1 && state.position.y == -1) {
        return { ...state, position: { x: logicalWidth / 2, y: logicalHeight / 2 } }
      }
      const clamped = constrainPositionToPlayMat(
        state.position,
        { width: BABY_WIDTH, height: BABY_HEIGHT }
      );
      if (clamped.x !== state.position.x || clamped.y !== state.position.y) {
        return { ...state, position: clamped };
      }
      return state;
    });
  });

  let animationFrameId: number;

  const updatePositionSmoothly = (targetPosition: { x: number, y: number }) => {
    const step = () => {
      update(currentState => {
        const { position } = currentState;
        const t = 0.1; // interpolation factor (0 < t <= 1)
        const newPosition = {
          x: lerp(position.x, targetPosition.x, t),
          y: lerp(position.y, targetPosition.y, t)
        };

        if (Math.abs(newPosition.x - targetPosition.x) < 0.5 && Math.abs(newPosition.y - targetPosition.y) < 0.5) {
          cancelAnimationFrame(animationFrameId);
          return { ...currentState, position: targetPosition };
        }

        return { ...currentState, position: newPosition };
      });

      animationFrameId = requestAnimationFrame(step);
    };

    cancelAnimationFrame(animationFrameId);
    animationFrameId = requestAnimationFrame(step);
  };

  return {
    subscribe,
    updatePosition: (
      target: { x: number, y: number },
      isRelativePosition: boolean = false
    ) => {
      update(state => {
        const { x, y } = isRelativePosition
          ? target
          : moveTo(state.position, target);

        const targetPosition = constrainPositionToPlayMat(
          {
            x: state.position.x + (x || 0),
            y: state.position.y + (y || 0)
          },
          {
            width: BABY_WIDTH,
            height: BABY_HEIGHT
          }
        );

        updatePositionSmoothly(targetPosition);

        return state;
      });
    },
    pickupToy: (toy: ToyState) => {
      update(data => {
        if (data.currentToy !== null) return data;

        const distance = calculateDistance(data.position, toy.position);

        if (distance > 100) return data;
        return ({ ...data, currentToy: toy })
      })
    },
    dropToy: () => {
      update(data => {
        if (data.currentToy === null) return data;
        return ({ ...data, currentToy: null })
      })
    },
    setCurrentToy: (toy: ToyState | null) => {
      update(data => {
        return ({ ...data, currentToy: toy })
      })
    },
    getCurrentToyAttributes: () => {
      let currentAttributes: string[] = [];
      update(data => {
        if (data.currentToy !== null) {
          const { attributes } = data.currentToy.data;
          currentAttributes = [...Object.keys(attributes)];
        }
        return data;
      });
      return currentAttributes;
    },
    initializePreferences: (amount: number = 3) => {
      update(data => {
        const attributes = new Set<ToyAttribute>();

        while (attributes.size < amount) {
          attributes.add(getRandomAttribute());
        }

        let value = 1;

        attributes.forEach(attribute => {
          data.preferences[attribute] = {
            value: parseFloat(value.toFixed(1)),
            category: getCategoryByToyAttribute(attribute),
          }

          value = Math.max(value - 0.2, 0.1);
        })

        return data;
      })
    },
    /**
     * Advance baby's aversions and boredom by `seconds`.
     * Holding a toy builds aversion to its attributes and changes boredom by how much
     * baby enjoys it (see getEnjoyment); holding nothing makes baby steadily more bored.
     */
    updateStats: (seconds: number) => {
      update(data => {
        const toy = data.currentToy;
        const heldAttributes = new Set<string>();

        if (toy) {
          for (const [key, attribute] of Object.entries(toy.data.attributes)) {
            if (!attribute || attribute.value <= 0) continue;
            const name = key as ToyAttribute;

            // liked attributes wear out more slowly
            const preference = data.preferences[name]?.value ?? 0;
            const categoryRate = attribute.category === "Other" ? BOREDOM_TUNING.otherAversionRate : 1;
            const buildUp = (preference > 0 ? attribute.value * BOREDOM_TUNING.preferredAversionRate * preference : attribute.value) * categoryRate;

            addAversion(data.aversions, name, buildUp * BOREDOM_TUNING.aversionRate * seconds, attribute.category);
            heldAttributes.add(name);
          }

          data.boredom -= getEnjoyment(data, toy) * BOREDOM_TUNING.boredomReliefRate * seconds;
        } else {
          data.boredom += BOREDOM_TUNING.noToyBoredomRate * seconds;
        }

        // aversions to attributes baby isn't playing with wear off
        for (const [key, aversion] of Object.entries(data.aversions)) {
          if (aversion && !heldAttributes.has(key)) {
            aversion.value = Math.max(aversion.value - BOREDOM_TUNING.aversionRecoveryRate * seconds, 0);
          }
        }

        data.boredom = Math.min(Math.max(data.boredom, 0), 1);

        return data;
      })
    },
    resetBabyStore: () => {
      cancelAnimationFrame(animationFrameId);
      const { logicalWidth, logicalHeight } = get(playMatStore);
      const position = playMatStore.isMeasured() ? { x: logicalWidth / 2, y: logicalHeight / 2 } : { x: -1, y: -1 };
      set({ ...setInitialState(), position });
    }
  }
}

export const babyStore = createBabyStore();
export type BabyStore = typeof babyStore;
