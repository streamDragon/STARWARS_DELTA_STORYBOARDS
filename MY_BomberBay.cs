using System.Collections;
using Unity.Netcode;
using UnityEngine;

/// <summary>
/// Gives the bomber its own bombs when the wave did not choose an MLB for it.
/// </summary>
[DisallowMultipleComponent]
public sealed class MY_BomberBay : MonoBehaviour
{
    [SerializeField] private GameObject bombLauncher;
    [SerializeField, Min(0f)] private float openAfterSeconds = 0.5f;

    private void OnEnable() => StartCoroutine(OpenBay());

    private IEnumerator OpenBay()
    {
        yield return new WaitForSeconds(openAfterSeconds);
        NetworkManager manager = NetworkManager.Singleton;
        bool authority = manager == null || !manager.IsListening || manager.IsServer;
        if (!authority || bombLauncher == null || GetComponentInChildren<MY_WaveWeapon>(true) != null) yield break;
        if (!MY_WaveWeapon.TryAttach(gameObject, bombLauncher, out string error))
            Debug.LogError($"[BomberBay] '{name}' could not load its bombs: {error}", this);
    }
}
