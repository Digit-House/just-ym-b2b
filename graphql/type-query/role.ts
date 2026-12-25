export const CREATE_ROLE = `
mutation CreateRole($data: RoleCreateInputDTO!, $stepUpCode: String) {
  createRole(data: $data, stepUpCode: $stepUpCode) {
    id
  }
}
`;

export const GET_ALL_ROLES = `
query FindAllRoles($params: RolePaginatedInput!) {
  findAllRoles(params: $params) {
    total
    data {
      createdAt
      description
      id
      name
      resellerId
      updatedAt
    }
  }
}
`

export const REMOVE_ROLE = `
mutation RemoveRole($removeRoleId: String!, $stepUpCode: String) {
  removeRole(id: $removeRoleId, stepUpCode: $stepUpCode) {
    message
    status
  }
}
`;