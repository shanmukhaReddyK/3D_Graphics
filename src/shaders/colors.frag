#version 330 core
out vec4 FragColor;

struct DirLight {
    vec3 direction;
    vec3 ambient;
    vec3 diffuse;
    vec3 specular;
};

struct PointLight {
    vec3 position;
    vec3 ambient;
    vec3 diffuse;
    vec3 specular;
    float constant;
    float linear;
    float quadratic;
};

struct SpotLight {
    vec3 position;
    vec3 direction;
    float cutOff;
    float outerCutOff;
    vec3 ambient;
    vec3 diffuse;
    vec3 specular;
    float constant;
    float linear;
    float quadratic;
};

#define NR_POINT_LIGHTS 4

in vec3 FragPos;
in vec2 TexCoords;
in mat3 TBN;

uniform sampler2D texture_diffuse1;
uniform sampler2D texture_specular1;
uniform sampler2D texture_normal1;

uniform vec3 viewPos;
uniform DirLight dirLight;
uniform PointLight pointLights[NR_POINT_LIGHTS];
uniform SpotLight spotLight;

const float SHININESS = 32.0;

// surface colours, sampled once in main()
vec3 albedo;
vec3 specMap;

vec3 Shade(vec3 lightDir, vec3 normal, vec3 viewDir,
           vec3 ambient, vec3 diffuse, vec3 specular) {
    float diff = max(dot(normal, lightDir), 0.0);
    vec3 reflectDir = reflect(-lightDir, normal);
    float spec = pow(max(dot(viewDir, reflectDir), 0.0), SHININESS);

    return ambient * albedo
         + diffuse * diff * albedo
         + specular * spec * specMap;
}

vec3 CalcDirLight(DirLight light, vec3 normal, vec3 viewDir) {
    return Shade(normalize(-light.direction), normal, viewDir,
                 light.ambient, light.diffuse, light.specular);
}

vec3 CalcPointLight(PointLight light, vec3 normal, vec3 viewDir) {
    vec3 lightDir = normalize(light.position - FragPos);
    float d = length(light.position - FragPos);
    float attenuation = 1.0 / (light.constant + light.linear * d + light.quadratic * d * d);

    return attenuation * Shade(lightDir, normal, viewDir,
                               light.ambient, light.diffuse, light.specular);
}

vec3 CalcSpotLight(SpotLight light, vec3 normal, vec3 viewDir) {
    vec3 lightDir = normalize(light.position - FragPos);
    float d = length(light.position - FragPos);
    float attenuation = 1.0 / (light.constant + light.linear * d + light.quadratic * d * d);

    float theta = dot(lightDir, normalize(-light.direction));
    float epsilon = light.cutOff - light.outerCutOff;
    float intensity = clamp((theta - light.outerCutOff) / epsilon, 0.0, 1.0);

    return attenuation * intensity * Shade(lightDir, normal, viewDir,
                                           light.ambient, light.diffuse, light.specular);
}

void main()
{
    albedo = texture(texture_diffuse1, TexCoords).rgb;
    specMap = texture(texture_specular1, TexCoords).rgb;

    vec3 n = texture(texture_normal1, TexCoords).rgb * 2.0 - 1.0;
    vec3 normal = normalize(TBN * n);
    vec3 viewDir = normalize(viewPos - FragPos);

    vec3 result = CalcDirLight(dirLight, normal, viewDir);
    for (int i = 0; i < NR_POINT_LIGHTS; i++)
        result += CalcPointLight(pointLights[i], normal, viewDir);
    // result += CalcSpotLight(spotLight, normal, viewDir);

    FragColor = vec4(result, 1.0);
}
