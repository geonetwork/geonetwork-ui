import { UserModel } from '@geonetwork-ui/common/domain/model/user/user.model'

export const createUserFixture = (
  overrides: Partial<UserModel> = {}
): UserModel => ({
  id: '46798',
  profile: 'Administrator',
  username: 'Gravin',
  name: 'Arnaud',
  surname: 'De Maison',
  email: 'a.demaison@geo2france.fr',
  organisation: 'Région Hauts-de-France',
  profileIcon:
    'https://www.gravatar.com/avatar/dbdffd183622800bcf8587328daf43a6?d=mp',
  ...overrides,
})

export const barbieUserFixture = (): UserModel =>
  createUserFixture({
    id: '46798',
    profile: 'Administrator',
    username: 'barbie',
    name: 'Barbara',
    surname: 'Roberts',
    email: 'barbie@email.org',
    organisation: 'Barbie Inc.',
    profileIcon:
      'https://www.gravatar.com/avatar/dbdffd183622800bcf8587328daf43a6?d=mp',
  })

export const johnDoeUserFixture = (): UserModel =>
  createUserFixture({
    id: '12345',
    profile: 'User',
    username: 'johndoe',
    name: 'John',
    surname: 'Doe',
    email: 'johndoe@email.com',
    organisation: 'Doe Enterprises',
    profileIcon:
      'https://www.gravatar.com/avatar/5f6d74eabcb57186a12f7c8ba40b4c9f?d=mp',
  })
