// The hosting for bigcapergames.com: one free website, and who's allowed to put a new version on it. provision.sh makes it.
targetScope = 'resourceGroup'

@description('Where the deployer is kept.')
param location string = resourceGroup().location
@description('Azure offers its websites in a few places. This is where both games are.')
param siteLocation string = 'westeurope'
@description('What GitHub says about itself when it asks to deploy. provision.sh works them out.')
param deploySubjects array

var tags = { app: 'big-caper-games' }

resource site 'Microsoft.Web/staticSites@2023-12-01' = {
  name: 'bigcaper-swa'
  location: siteLocation
  tags: tags
  sku: { name: 'Free', tier: 'Free' }
  properties: { allowConfigFileUpdates: true, stagingEnvironmentPolicy: 'Disabled' }
}

resource deployer 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: 'bigcaper-deploy'
  location: location
  tags: tags
}

@batchSize(1)
resource trusts 'Microsoft.ManagedIdentity/userAssignedIdentities/federatedIdentityCredentials@2023-01-31' = [for (subject, i) in deploySubjects: {
  parent: deployer
  name: 'github-${i}'
  properties: {
    issuer: 'https://token.actions.githubusercontent.com'
    audiences: [ 'api://AzureADTokenExchange' ]
    subject: subject
  }
}]

// It can change this one website and nothing else in the subscription.
var contributor = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'b24988ac-6180-42a0-ab88-20f7382dd24c')
resource mayDeploy 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(site.id, deployer.id, contributor)
  scope: site
  properties: { principalId: deployer.properties.principalId, principalType: 'ServicePrincipal', roleDefinitionId: contributor }
}

output clientId string = deployer.properties.clientId
output hostname string = site.properties.defaultHostname
