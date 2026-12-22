using UnityEngine;

/// <summary>
/// Moves the bomber's loose parts: the jaw bites, the saw spins, the bomb doors swing, the gun
/// searches and the engines burn. Visual only; every peer plays it locally.
/// </summary>
[DisallowMultipleComponent]
public sealed class MY_BomberAnimation : MonoBehaviour
{
    [SerializeField] private Transform jaw;
    [SerializeField] private Transform saw;
    [SerializeField] private Transform leftDoor;
    [SerializeField] private Transform rightDoor;
    [SerializeField] private Transform turret;
    [SerializeField] private Transform[] flames;

    [Header("Jaw")]
    [SerializeField] private float jawOpenDegrees = 9f;
    [SerializeField] private float jawBiteDegrees = 15f;
    [SerializeField, Min(0.2f)] private float secondsBetweenBites = 2.2f;

    [Header("Saw, doors, gun")]
    [SerializeField] private float sawDegreesPerSecond = 420f;
    [SerializeField] private float doorOpenDegrees = 112f;
    [SerializeField, Min(0.1f)] private float doorSeconds = 0.8f;
    [SerializeField] private float turretSweepDegrees = 14f;

    private Vector3[] flameScales;
    private float phase;
    private float doors;

    private void Awake()
    {
        flameScales = new Vector3[flames != null ? flames.Length : 0];
        for (int i = 0; i < flameScales.Length; i++)
            if (flames[i] != null) flameScales[i] = flames[i].localScale;
    }

    private void OnEnable()
    {
        phase = Random.value * 10f;
        doors = 0f;
    }

    private void Update()
    {
        float time = Time.time + phase;

        float bite = Mathf.Pow(Mathf.Max(0f, Mathf.Sin(time * 2f * Mathf.PI / secondsBetweenBites)), 6f);
        Turn(jaw, jawOpenDegrees - jawBiteDegrees * bite);

        if (saw != null) saw.Rotate(0f, 0f, sawDegreesPerSecond * Time.deltaTime, Space.Self);

        doors = Mathf.MoveTowards(doors, 1f, Time.deltaTime / doorSeconds);
        float door = Mathf.SmoothStep(0f, doorOpenDegrees, doors) + doors * 4f * Mathf.Sin(time * 5f);
        Turn(leftDoor, -door);
        Turn(rightDoor, door);

        Turn(turret, turretSweepDegrees * Mathf.Sin(time * 1.3f));

        for (int i = 0; i < flameScales.Length; i++)
        {
            if (flames[i] == null) continue;
            float burn = Mathf.Lerp(0.75f, 1.35f, Mathf.PerlinNoise(time * 9f, i * 7.3f));
            Vector3 scale = flameScales[i];
            flames[i].localScale = new Vector3(scale.x * burn, scale.y * Mathf.Lerp(1.1f, 0.9f, burn - 0.35f), scale.z);
        }
    }

    private static void Turn(Transform part, float degrees)
    {
        if (part != null) part.localRotation = Quaternion.Euler(0f, 0f, degrees);
    }
}
