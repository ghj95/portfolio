---
title: "Q-learning sur Frozen Lake"
date: 2025-03-13
permalink: /fr/frozen-lake/
excerpt: ""
lang: fr
alt_url: /posts/2025/03/blog-post-1/
blog_fr: true
---

<div style="display: flex; flex-wrap: wrap; row-gap: 6px; margin: 0 0 20px -11px; clip-path: inset(0 0 0 11px);">
  <span style="border-left: 1px solid #cfd4d7; color: #6f777d; padding: 0 10px; font-size: 0.75em; line-height: 1.3;">Python</span>
  <span style="border-left: 1px solid #cfd4d7; color: #6f777d; padding: 0 10px; font-size: 0.75em; line-height: 1.3;">Gymnasium</span>
  <span style="border-left: 1px solid #cfd4d7; color: #6f777d; padding: 0 10px; font-size: 0.75em; line-height: 1.3;">NumPy</span>
  <span style="border-left: 1px solid #cfd4d7; color: #6f777d; padding: 0 10px; font-size: 0.75em; line-height: 1.3;">Matplotlib</span>
</div>

<img src="/portfolio/images/blog/frozen_lake-1.gif" alt="Animation de Frozen Lake" width="280px" style="float: right; box-shadow: 0 0 10px rgba(0, 0, 0, 0.3); margin-left: 25px; margin-bottom: 15px;">

## Le défi

Entraîner un agent par Q-learning à résoudre l'[environnement Frozen Lake](https://gymnasium.farama.org/environments/toy_text/frozen_lake/) de la bibliothèque Gymnasium.

Le lac est une grille de 4x4. L'agent part du coin supérieur gauche et doit atteindre l'objectif dans le coin inférieur droit sans tomber dans un trou. Il peut se déplacer vers la gauche, le bas, la droite ou le haut.

Avec `is_slippery=True`, la glace est glissante : le déplacement voulu se produit $$\frac{1}{3}$$ du temps. Les autres $$\frac{2}{3}$$ du temps, l'agent glisse perpendiculairement à la direction voulue.

<div style="clear: both;"></div>

## Q-learning

1. L'agent observe son état actuel.
2. Il choisit une action.
3. Il reçoit une récompense et passe à un nouvel état.
4. Il met à jour la valeur de cette action dans la table Q.
5. Il recommence jusqu'à ce qu'il atteigne l'objectif, tombe dans un trou ou n'ait plus de déplacements.

La table Q est de 16x4 : une ligne pour chaque position sur le lac et une colonne pour chaque action. Elle est mise à jour avec cette formule :

<div align="center">
$$Q(s, a) \leftarrow Q(s, a) + \alpha \cdot [R + \gamma \cdot \max_{a'} Q(s', a')  - Q(s, a)]$$
</div>

Où :
- $$Q(s, a)$$ est la valeur Q pour l'état $$s$$ et l'action $$a$$
- $$\alpha$$ est le taux d'apprentissage
- $$R$$ est la récompense reçue après l'action $$a$$ dans l'état $$s$$
- $$\gamma$$ est le facteur d'actualisation, qui détermine le poids des récompenses futures
- $$\max_{a'} Q(s', a')$$ est la valeur Q la plus élevée dans l'état suivant $$s'$$

## Implémentation

### Initialisation

La table Q commence à zéro pour l'entraînement. Pour le test, une table entraînée est chargée depuis `lake.pkl`.

```python
# Defining the function of the problem
def run(episodes, is_training, render=False):

  # Creating the environment
  env = gym.make('FrozenLake-v1', map_name='4x4', is_slippery=True, render_mode='human' if render else None)

  # Q-table initialization (training/testing)
  if(is_training):
    q = np.zeros((env.observation_space.n, env.action_space.n))
  else:
    f = open('lake.pkl', 'rb')
    q = pickle.load(f)
    f.close()

  # Hyperparameter configuration
  learning_rate_alpha = 0.9
  discount_factor_gamma = 0.9
  epsilon = 1
  epsilon_decay = 0.0001
  random_number = np.random.default_rng()
  rewards_per_episode = np.zeros(episodes)
```

### Boucle d'entraînement et de test

Les actions sont choisies avec une politique epsilon-gloutonne : une action aléatoire avec une probabilité epsilon, sinon l'action ayant la valeur Q la plus élevée. Epsilon commence à 1 et diminue de 0,0001 par épisode, jusqu'à un minimum de 0,01. Le taux d'apprentissage commence à 0,9 et passe à 0,1 quand epsilon atteint 0,1.

```python
# Initializing the loop
for i in range(episodes):
  state = env.reset()[0]
  terminated = False
  truncated = False

  while(not terminated and not truncated):
    # Action selection (epsilon-greedy strategy)
    if is_training and random_number.random() < epsilon:
      action = env.action_space.sample()
    else:
      action = np.argmax(q[state,:])
    
    # Environment interaction
    new_state, reward, terminated, truncated, _ = env.step(action)

    # Q-table update (when learning)
    if is_training:
      q[state, action] = q[state, action] + learning_rate_alpha * (
        reward + discount_factor_gamma * np.max(q[new_state]) - q[state, action]
      )

    state = new_state

  # Update learning parameters as time moves on to decrease exploration
  epsilon = max(epsilon - epsilon_decay, 0.01)
  if(epsilon <= 0.1):
    learning_rate_alpha = 0.1
  
  # Mark the current episode as successful if a reward was received
  if reward == 1:
    rewards_per_episode[i] = 1
```

### Graphique de performance

Le graphique montre la somme mobile des récompenses. Chaque succès vaut 1.

```python
sum_rewards = np.zeros(episodes)
for t in range(episodes):
  sum_rewards[t] = np.sum(rewards_per_episode[max(0, t-100):(t+1)])

plt.figure(figsize=(8, 5), facecolor='none')
plt.plot(sum_rewards, color='#1976D2', linewidth=1.5)
plt.title('FrozenLake-v1 Performance')
plt.xlabel('Episode')
plt.ylabel('Cumulative Reward')
plt.grid(True, linestyle='--', alpha=0.3)
plt.tight_layout()

plt.savefig('lake.png', transparent=True, dpi=100)
plt.close()
```

### Sauvegarde de la table Q

```python
if is_training:
  f = open('lake.pkl', 'wb')
  pickle.dump(q, f)
  f.close()
```

## Résultats

L'agent a été entraîné pendant 15 000 épisodes, une fois avec `is_slippery=False` (déterministe) et une fois avec `is_slippery=True` (stochastique). Les graphiques montrent la somme mobile des récompenses sur environ 100 épisodes.

<div style="display: flex; justify-content: space-between; margin-bottom: 20px; flex-wrap: wrap;">
  <div style="width: 48%; min-width: 300px; margin-bottom: 15px;">
    <img src="/portfolio/images/blog/lake_4x4_noslip.png" alt="Résultats sans glace glissante" style="width: 100%; box-shadow: 0 0 10px rgba(0, 0, 0, 0.3);">
    <p style="text-align: center; font-style: italic; font-size: 0.9em; margin-top: 5px;">Environnement déterministe</p>
  </div>
  <div style="width: 48%; min-width: 300px; margin-bottom: 15px;">
    <img src="/portfolio/images/blog/lake_4x4_slip.png" alt="Résultats avec glace glissante" style="width: 100%; box-shadow: 0 0 10px rgba(0, 0, 0, 0.3);">
    <p style="text-align: center; font-style: italic; font-size: 0.9em; margin-top: 5px;">Environnement stochastique</p>
  </div>
</div>

Dans l'environnement stochastique :

- L'agent a besoin de plus d'épisodes avant de réussir de façon constante.
- La courbe d'apprentissage a des plateaux.
- Le taux de succès final est plus bas, car l'agent peut encore glisser dans un trou après l'entraînement.

Les agents entraînés se comportent aussi différemment :

<div style="display: flex; justify-content: space-between; margin-bottom: 20px; flex-wrap: wrap;">
  <div style="width: 48%; min-width: 300px; margin-bottom: 15px;">
    <img src="/portfolio/images/blog/fl_4x4_noslip.gif" alt="Agent sans glace glissante" style="width: 100%; max-width: 300px; display: block; margin: 0 auto; box-shadow: 0 0 10px rgba(0, 0, 0, 0.3);">
    <p style="text-align: center; font-style: italic; font-size: 0.9em; margin-top: 5px;">Environnement déterministe</p>
  </div>
  <div style="width: 48%; min-width: 300px; margin-bottom: 15px;">
    <img src="/portfolio/images/blog/fl_4x4_slip.gif" alt="Agent avec glace glissante" style="width: 100%; max-width: 300px; display: block; margin: 0 auto; box-shadow: 0 0 10px rgba(0, 0, 0, 0.3);">
    <p style="text-align: center; font-style: italic; font-size: 0.9em; margin-top: 5px;">Environnement stochastique</p>
  </div>
</div>

- **Déterministe** : l'agent prend l'un des chemins les plus courts vers l'objectif.
- **Stochastique** : l'agent se déplace souvent vers les bords de la grille, où il peut seulement rester sur place ou glisser le long du bord. Cela demande plus de déplacements, mais réduit le risque de tomber dans un trou.
