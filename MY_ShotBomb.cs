using UnityEngine;

namespace MY_Varia
{
    /// <summary>
    /// A falling bomb. Ships, players and humanity vehicles are hit through the ordinary projectile
    /// contact. Level buildings are on layers that enemy bullets fly through, so the bomb looks for
    /// the ground by itself and explodes on it.
    /// </summary>
    public sealed class MY_ShotBomb : MY_ShotGravitational
    {
        [Header("Bomb")]
        public LayerMask GroundLayers;
        public GameObject GroundExplosion;
        [Min(0.1f)] public float GroundExplosionScale = 1f;

        private static readonly RaycastHit2D[] s_hits = new RaycastHit2D[8];
        private static readonly Collider2D[] s_overlaps = new Collider2D[8];

        private Rigidbody2D bombBody;
        private Vector2 previousPosition;
        private bool tracking;
        private bool clearOfGround;

        protected override void OnEnable()
        {
            base.OnEnable();
            tracking = false;
        }

        private void FixedUpdate()
        {
            if (!isInitialized) return;
            if (bombBody == null) bombBody = GetComponent<Rigidbody2D>();
            Vector2 position = bombBody.position;
            if (bombBody.linearVelocity.sqrMagnitude > 0.01f)
                bombBody.SetRotation(Mathf.Atan2(bombBody.linearVelocity.y, bombBody.linearVelocity.x) * Mathf.Rad2Deg);

            if (!tracking)
            {
                tracking = true;
                clearOfGround = false;
                previousPosition = position;
            }

            // A bomb released in front of a roof first falls clear of it; it explodes on the next ground.
            if (!clearOfGround) clearOfGround = !IsInsideGround(position);
            else if (TryFindGround(previousPosition, position, out Vector2 point)) ExplodeOnGround(point);
            previousPosition = position;
        }

        private ContactFilter2D GroundFilter()
        {
            var filter = new ContactFilter2D { useTriggers = false };
            filter.SetLayerMask(GroundLayers);
            return filter;
        }

        private bool IsInsideGround(Vector2 position)
        {
            int count = Physics2D.OverlapPoint(position, GroundFilter(), s_overlaps);
            for (int i = 0; i < count; i++)
                if (IsGround(s_overlaps[i])) return true;
            return false;
        }

        private bool TryFindGround(Vector2 from, Vector2 to, out Vector2 point)
        {
            int count = Physics2D.Linecast(from, to, GroundFilter(), s_hits);
            for (int i = 0; i < count; i++)
            {
                if (!IsGround(s_hits[i].collider)) continue;
                point = s_hits[i].point;
                return true;
            }
            point = to;
            return false;
        }

        private static bool IsGround(Collider2D candidate) =>
            candidate != null && !candidate.CompareTag("RectangleBound") && !IsProjectDamageTarget(candidate.gameObject);

        private void ExplodeOnGround(Vector2 point)
        {
            if (!TryClaimImpact()) return;
            if (GroundExplosion != null)
            {
                GameObject explosion = Instantiate(GroundExplosion, point, Quaternion.identity);
                explosion.transform.localScale *= GroundExplosionScale;
                Destroy(explosion, 4f);
            }
            if (!TryBeginImpactLinger("MY_ShotBomb/ground")) RePoolOrDestroy();
        }
    }
}
